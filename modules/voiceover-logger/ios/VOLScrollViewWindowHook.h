#import <UIKit/UIKit.h>

NS_ASSUME_NONNULL_BEGIN

typedef void (^VOLScrollViewWindowChangeHandler)(UIScrollView *scrollView);

/*
 * Calls `handler` on the main thread after every `-didMoveToWindow` of an instance of the named
 * `UIScrollView` subclass, after the class's own implementation has run. The class is looked up by
 * name so no React Native header is needed. Hooking a class again keeps the first hook and its handler.
 * Returns NO, and hooks nothing, when no `UIScrollView` subclass has that name.
 */
@interface VOLScrollViewWindowHook : NSObject

+ (BOOL)installOnClassNamed:(NSString *)className handler:(VOLScrollViewWindowChangeHandler)handler
    NS_SWIFT_NAME(install(onClassNamed:handler:));

@end

NS_ASSUME_NONNULL_END
