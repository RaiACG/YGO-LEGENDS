// Fetches a picture for the title; see PicturePicker.h. Apple's own picker shows the photos and hands over only the
// chosen one, so the app needs no permission for the library.
#import "PicturePicker.h"

static const CGFloat kLongestSide = 2560;
static const CGFloat kQuality = 0.92;

@implementation PicturePicker {
    NSString *_path;
    void (^_done)(NSNumber *);
}

- (void)pickFrom:(NSString *)source to:(NSString *)path done:(void (^)(NSNumber *found))done {
    _path = path;
    _done = done;
    if ([source isEqualToString:@"clipboard"]) {
        [self save:UIPasteboard.generalPasteboard.image];
        return;
    }
    UIViewController *screen = [self topScreen];
    if ([screen isKindOfClass:PHPickerViewController.class]) return;
    PHPickerConfiguration *configuration = [PHPickerConfiguration new];
    configuration.filter = PHPickerFilter.imagesFilter;
    PHPickerViewController *picker = [[PHPickerViewController alloc] initWithConfiguration:configuration];
    picker.delegate = self;
    [screen presentViewController:picker animated:YES completion:nil];
}

- (UIViewController *)topScreen {
    UIViewController *screen = nil;
    for (UIScene *scene in UIApplication.sharedApplication.connectedScenes) {
        if ([scene isKindOfClass:UIWindowScene.class])
            screen = ((UIWindowScene *)scene).windows.firstObject.rootViewController;
    }
    while (screen.presentedViewController) screen = screen.presentedViewController;
    return screen;
}

- (void)picker:(PHPickerViewController *)picker didFinishPicking:(NSArray<PHPickerResult *> *)results {
    [picker dismissViewControllerAnimated:YES completion:nil];
    NSItemProvider *item = results.firstObject.itemProvider;
    if (!item) {
        _done(nil);
        return;
    }
    if (![item canLoadObjectOfClass:UIImage.class]) {
        _done(@NO);
        return;
    }
    [item loadObjectOfClass:UIImage.class
          completionHandler:^(id<NSItemProviderReading> image, NSError *error) {
              if (error) NSLog(@"DUEL picture failed: %@", error);
              dispatch_async(dispatch_get_main_queue(), ^{ [self save:(UIImage *)image]; });
          }];
}

// Draws the picture anew: upright, whatever way the camera was held, and no larger than the display can show.
- (void)save:(UIImage *)image {
    CGFloat longest = MAX(image.size.width, image.size.height) * image.scale;
    if (longest <= 0) {
        _done(@NO);
        return;
    }
    CGFloat share = image.scale * MIN(1, kLongestSide / longest);
    CGSize size = CGSizeMake(round(image.size.width * share), round(image.size.height * share));
    UIGraphicsImageRendererFormat *format = [UIGraphicsImageRendererFormat new];
    format.scale = 1;
    format.opaque = YES;
    UIGraphicsImageRenderer *renderer = [[UIGraphicsImageRenderer alloc] initWithSize:size format:format];
    NSData *data = [renderer JPEGDataWithCompressionQuality:kQuality
                                                    actions:^(UIGraphicsImageRendererContext *context) {
                                                        [image drawInRect:CGRectMake(0, 0, size.width, size.height)];
                                                    }];
    _done(@([data writeToFile:_path atomically:YES]));
}

@end
