// Fetches a picture for the title or a card (android/godot/scripts/picked_picture.gd) from Photos or the clipboard.
#import <PhotosUI/PhotosUI.h>
#import <UIKit/UIKit.h>

@interface PicturePicker : NSObject <PHPickerViewControllerDelegate>
// What covers the display now; a picker is shown over it.
+ (UIViewController *)topScreen;
// `source`: "photos" or "clipboard". Writes a JPEG to `path` and, where iOS finds somebody in the picture, who is in it
// to `outline`, white on black; then calls `done` on the main thread: whether there is
// one, or nil when the player chose nothing.
- (void)pickFrom:(NSString *)source to:(NSString *)path outline:(NSString *)outline done:(void (^)(NSNumber *found))done;
@end
