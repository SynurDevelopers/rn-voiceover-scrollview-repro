#import <UIKit/UIKit.h>

NS_ASSUME_NONNULL_BEGIN

typedef void (^VOLAccessibilityEventHandler)(NSInteger reactTag, NSString *eventType, UIView *_Nullable componentView);

/*
 * Calls `handler` on the main thread after every
 * `-[RCTMountingManager synchronouslyDispatchAccessbilityEventOnUIThread:eventType:]`, the method that
 * posts `UIAccessibilityLayoutChangedNotification` for `AccessibilityInfo.sendAccessibilityEvent(ref, 'focus')`
 * in React Native 0.86.3 Fabric. `componentView` is the view React Native resolved for `reactTag`.
 * The class and selector are looked up by name so no React Native header is needed. Installing again
 * keeps the first hook and its handler. Returns NO, and hooks nothing, when the class or method is missing.
 */
@interface VOLAccessibilityEventHook : NSObject

@property (class, nonatomic, readonly) NSString *hookedMethodDescription;

+ (BOOL)installWithHandler:(VOLAccessibilityEventHandler)handler NS_SWIFT_NAME(install(handler:));

@end

NS_ASSUME_NONNULL_END
