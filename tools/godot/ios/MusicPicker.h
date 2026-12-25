// Lets the player choose songs for the game's music (android/godot/scripts/own_music.gd) in the Files browser.
#import <UIKit/UIKit.h>

@interface MusicPicker : NSObject <UIDocumentPickerDelegate>
// Copies the chosen songs into `folder`: MP3 files as they are, any other kind iOS can read as WAV. Then calls `done` on
// the main thread with how many arrived and how many could not be read; not at all when the player chose nothing.
- (void)pickInto:(NSString *)folder done:(void (^)(NSInteger added, NSInteger failed))done;
@end
