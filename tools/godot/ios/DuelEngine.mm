// The rules engine of the iOS duel app: a web view hidden behind the Godot screen runs web/duel-link.html (the web
// client's engine and CPU), and this passes its messages to and from android/godot/scripts/link.gd, which listens on a
// port of this device: JSON, one message per line.
// Plain sockets, not URLSession or a WebSocket in the page: those follow the network rules of the app around this one
// when it runs in LiveContainer.
#import <UIKit/UIKit.h>
#import <WebKit/WebKit.h>

#import "MusicPicker.h"
#import "PicturePicker.h"

#include <arpa/inet.h>
#include <signal.h>
#include <sys/socket.h>
#include <unistd.h>

static NSString *const kScheme = @"app";
static NSString *const kPage = @"app://duel/duel-link.html";
// What the page asks for below this folder is one of the player's files, with its whole path.
static NSString *const kOwnFiles = @"/documents/";
static NSString *const kPickPicture = @"pick-picture";
static NSString *const kPickMusic = @"pick-music";
static const uint16_t kPort = 47811;
static const useconds_t kRetryMicroseconds = 300000;
static const NSTimeInterval kWindowRetrySeconds = 0.1;
static const size_t kReadSize = 65536;
static const CGFloat kHiddenSize = 16;

@interface DuelEngine : NSObject <WKURLSchemeHandler, WKScriptMessageHandler, WKNavigationDelegate>
@end

@implementation DuelEngine {
    WKWebView *_page;
    dispatch_queue_t _writes;
    int _socket;
    PicturePicker *_pictures;
    MusicPicker *_songs;
}

+ (DuelEngine *)shared {
    static DuelEngine *engine = [DuelEngine new];
    return engine;
}

// Waits for Godot's window, then puts the page behind everything in it: a web view outside a window is put to sleep.
- (void)start {
    UIWindow *window = nil;
    for (UIScene *scene in UIApplication.sharedApplication.connectedScenes) {
        if ([scene isKindOfClass:UIWindowScene.class]) window = ((UIWindowScene *)scene).windows.firstObject;
    }
    if (!window) {
        dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(kWindowRetrySeconds * NSEC_PER_SEC)),
                       dispatch_get_main_queue(), ^{ [self start]; });
        return;
    }
    _socket = -1;
    _pictures = [PicturePicker new];
    _songs = [MusicPicker new];
    _writes = dispatch_queue_create("duel.writes", DISPATCH_QUEUE_SERIAL);
    // Writing to a connection iOS closed must fail, not end the app.
    signal(SIGPIPE, SIG_IGN);
    WKWebViewConfiguration *configuration = [WKWebViewConfiguration new];
    [configuration setURLSchemeHandler:self forURLScheme:kScheme];
    [configuration.userContentController addScriptMessageHandler:self name:@"duel"];
    _page = [[WKWebView alloc] initWithFrame:CGRectMake(0, 0, kHiddenSize, kHiddenSize) configuration:configuration];
    _page.userInteractionEnabled = NO;
    _page.navigationDelegate = self;
    [window insertSubview:_page atIndex:0];
    [self load];
}

- (void)load {
    NSLog(@"DUEL page starts");
    [_page loadRequest:[NSURLRequest requestWithURL:[NSURL URLWithString:kPage]]];
}

// iOS may end the page's process to free memory; the duel is lost, but a new one can start.
- (void)webViewWebContentProcessDidTerminate:(WKWebView *)webView {
    NSLog(@"DUEL page ended");
    [self load];
}

- (void)webView:(WKWebView *)webView didFailProvisionalNavigation:(WKNavigation *)navigation withError:(NSError *)error {
    NSLog(@"DUEL page failed: %@", error);
}

- (void)webView:(WKWebView *)webView didFinishNavigation:(WKNavigation *)navigation {
    NSLog(@"DUEL page opened");
}

// --- the page's files ---

- (void)webView:(WKWebView *)webView startURLSchemeTask:(id<WKURLSchemeTask>)task {
    NSURL *file = [self fileAt:task.request.URL.path];
    NSData *data = [NSData dataWithContentsOfURL:file options:NSDataReadingMappedIfSafe error:nil];
    NSLog(@"DUEL %@ %@", data ? @"serves" : @"misses", task.request.URL.path);
    NSDictionary *types = @{
        @"html" : @"text/html",
        @"js" : @"text/javascript",
        @"mjs" : @"text/javascript",
        @"json" : @"application/json",
        @"wasm" : @"application/wasm",
    };
    NSDictionary *headers = @{
        @"Content-Type" : types[file.pathExtension] ?: @"application/octet-stream",
        @"Content-Length" : @(data.length).stringValue,
    };
    [task didReceiveResponse:[[NSHTTPURLResponse alloc] initWithURL:task.request.URL
                                                         statusCode:data ? 200 : 404
                                                        HTTPVersion:@"HTTP/1.1"
                                                       headerFields:headers]];
    [task didReceiveData:data ?: NSData.data];
    [task didFinish];
}

- (NSURL *)fileAt:(NSString *)path {
    if ([path hasPrefix:kOwnFiles]) return [NSURL fileURLWithPath:[path substringFromIndex:kOwnFiles.length - 1]];
    return [[NSBundle.mainBundle.bundleURL URLByAppendingPathComponent:@"web"] URLByAppendingPathComponent:path];
}

- (void)webView:(WKWebView *)webView stopURLSchemeTask:(id<WKURLSchemeTask>)task {
}

// --- messages ---

- (void)userContentController:(WKUserContentController *)controller didReceiveScriptMessage:(WKScriptMessage *)message {
    NSString *text = message.body;
    if ([text isEqualToString:@"loaded"]) {
        NSLog(@"DUEL engine loaded");
        static dispatch_once_t once;
        dispatch_once(&once, ^{ [NSThread detachNewThreadSelector:@selector(read) toTarget:self withObject:nil]; });
        return;
    }
    if ([text hasPrefix:@"failed"]) {
        NSLog(@"DUEL %@", text);
        return;
    }
    [self tell:text];
}

// Sends the screen one message.
- (void)tell:(NSString *)text {
    NSData *line = [[text stringByAppendingString:@"\n"] dataUsingEncoding:NSUTF8StringEncoding];
    dispatch_async(_writes, ^{
        const char *bytes = (const char *)line.bytes;
        for (size_t sent = 0; sent < line.length;) {
            ssize_t count = send(self->_socket, bytes + sent, line.length - sent, 0);
            if (count <= 0) return;
            sent += count;
        }
    });
}

// Runs for good on its own thread: connects to the screen, hands its lines to the page, and connects again when the
// connection ends (iOS closes it while the phone is locked).
- (void)read {
    sockaddr_in address = {};
    address.sin_family = AF_INET;
    address.sin_port = htons(kPort);
    address.sin_addr.s_addr = htonl(INADDR_LOOPBACK);
    while (true) {
        @autoreleasepool {
            int connection = socket(AF_INET, SOCK_STREAM, 0);
            if (connect(connection, (sockaddr *)&address, sizeof(address)) == 0) {
                dispatch_sync(_writes, ^{ self->_socket = connection; });
                NSMutableData *pending = [NSMutableData data];
                char buffer[kReadSize];
                ssize_t count;
                while ((count = recv(connection, buffer, sizeof(buffer), 0)) > 0) {
                    [pending appendBytes:buffer length:count];
                    [self deliver:pending];
                }
            }
            close(connection);
        }
        usleep(kRetryMicroseconds);
    }
}

// Passes on the complete lines and keeps the rest.
- (void)deliver:(NSMutableData *)pending {
    NSData *newline = [NSData dataWithBytes:"\n" length:1];
    NSRange end;
    while ((end = [pending rangeOfData:newline options:0 range:NSMakeRange(0, pending.length)]).location != NSNotFound) {
        NSString *line = [[NSString alloc] initWithData:[pending subdataWithRange:NSMakeRange(0, end.location)]
                                               encoding:NSUTF8StringEncoding];
        [pending replaceBytesInRange:NSMakeRange(0, end.location + 1) withBytes:NULL length:0];
        dispatch_async(dispatch_get_main_queue(), ^{
            if ([self pick:line]) return;
            [self->_page callAsyncJavaScript:@"duelMessage(text)"
                                   arguments:@{@"text" : line}
                                     inFrame:nil
                              inContentWorld:WKContentWorld.pageWorld
                           completionHandler:nil];
        });
    }
}

// The messages that are not for the page: the screen wants a picture or songs. False for any other.
- (BOOL)pick:(NSString *)line {
    if (![line containsString:kPickPicture] && ![line containsString:kPickMusic]) return NO;
    NSDictionary *wish = [NSJSONSerialization JSONObjectWithData:[line dataUsingEncoding:NSUTF8StringEncoding]
                                                         options:0
                                                           error:nil];
    if ([wish[@"t"] isEqual:kPickPicture]) {
        [self pickPicture:wish];
    } else if ([wish[@"t"] isEqual:kPickMusic]) {
        [self pickMusic:wish];
    } else {
        return NO;
    }
    return YES;
}

- (void)pickPicture:(NSDictionary *)wish {
    [_pictures pickFrom:wish[@"from"]
                     to:wish[@"to"]
                outline:wish[@"outline"]
                   done:^(NSNumber *found) {
                       if (!found) return;
                       [self tell:found.boolValue ? @"{\"t\":\"picture\",\"found\":true}"
                                                  : @"{\"t\":\"picture\",\"found\":false}"];
                   }];
}

- (void)pickMusic:(NSDictionary *)wish {
    [_songs pickInto:wish[@"to"]
                done:^(NSInteger added, NSInteger failed) {
                    [self tell:[NSString stringWithFormat:@"{\"t\":\"music\",\"added\":%ld,\"failed\":%ld}", (long)added,
                                                          (long)failed]];
                }];
}

@end

// Godot calls these around its own start and end (a full Xcode export generates them for its plugins).
void godot_apple_embedded_plugins_initialize() {
    dispatch_async(dispatch_get_main_queue(), ^{ [DuelEngine.shared start]; });
}

void godot_apple_embedded_plugins_deinitialize() {
}
