// Fetches songs; see MusicPicker.h.
#import "MusicPicker.h"

#import <AVFoundation/AVFoundation.h>
#import <UniformTypeIdentifiers/UniformTypeIdentifiers.h>

#import "PicturePicker.h"

static const AVAudioFrameCount kFramesAtOnce = 65536;

@implementation MusicPicker {
    NSString *_folder;
    void (^_done)(NSInteger, NSInteger);
}

- (void)pickInto:(NSString *)folder done:(void (^)(NSInteger added, NSInteger failed))done {
    _folder = folder;
    _done = done;
    UIViewController *screen = [PicturePicker topScreen];
    if ([screen isKindOfClass:UIDocumentPickerViewController.class]) return;
    UIDocumentPickerViewController *picker =
        [[UIDocumentPickerViewController alloc] initForOpeningContentTypes:@[ UTTypeAudio ] asCopy:YES];
    picker.allowsMultipleSelection = YES;
    picker.delegate = self;
    [screen presentViewController:picker animated:YES completion:nil];
}

- (void)documentPicker:(UIDocumentPickerViewController *)picker didPickDocumentsAtURLs:(NSArray<NSURL *> *)songs {
    NSString *folder = _folder;
    void (^done)(NSInteger, NSInteger) = _done;
    dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED, 0), ^{
        NSInteger added = 0;
        for (NSURL *song in songs) added += [MusicPicker keep:song in:folder] ? 1 : 0;
        dispatch_async(dispatch_get_main_queue(), ^{ done(added, (NSInteger)songs.count - added); });
    });
}

+ (BOOL)keep:(NSURL *)song in:(NSString *)folder {
    NSString *name = song.lastPathComponent.stringByDeletingPathExtension;
    BOOL asItIs = [song.pathExtension.lowercaseString isEqualToString:@"mp3"];
    NSString *file = [name stringByAppendingPathExtension:asItIs ? @"mp3" : @"wav"];
    NSURL *target = [[NSURL fileURLWithPath:folder isDirectory:YES] URLByAppendingPathComponent:file];
    [NSFileManager.defaultManager removeItemAtURL:target error:nil];
    NSError *error = nil;
    BOOL kept = asItIs ? [NSFileManager.defaultManager copyItemAtURL:song toURL:target error:&error]
                       : [MusicPicker convert:song to:target error:&error];
    if (!kept) {
        NSLog(@"DUEL song not kept: %@", error);
        [NSFileManager.defaultManager removeItemAtURL:target error:nil];
    }
    return kept;
}

// Godot plays no AAC, so the song is written out again as plain 16-bit sound.
+ (BOOL)convert:(NSURL *)song to:(NSURL *)target error:(NSError **)error {
    AVAudioFile *source = [[AVAudioFile alloc] initForReading:song error:error];
    if (!source) return NO;
    AVAudioFormat *format = source.processingFormat;
    NSDictionary *settings = @{
        AVFormatIDKey : @(kAudioFormatLinearPCM),
        AVSampleRateKey : @(format.sampleRate),
        AVNumberOfChannelsKey : @(format.channelCount),
        AVLinearPCMBitDepthKey : @16,
        AVLinearPCMIsFloatKey : @NO,
        AVLinearPCMIsBigEndianKey : @NO,
    };
    AVAudioFile *copy = [[AVAudioFile alloc] initForWriting:target settings:settings error:error];
    AVAudioPCMBuffer *part = [[AVAudioPCMBuffer alloc] initWithPCMFormat:format frameCapacity:kFramesAtOnce];
    if (!copy || !part) return NO;
    while (source.framePosition < source.length) {
        if (![source readIntoBuffer:part error:error]) return NO;
        if (part.frameLength == 0) break;
        if (![copy writeFromBuffer:part error:error]) return NO;
    }
    return YES;
}

@end
