#import "VOLScrollViewWindowHook.h"

#import <objc/message.h>
#import <objc/runtime.h>

static NSMutableSet<Class> *hookedClasses;

static void runSuperclassDidMoveToWindow(UIScrollView *scrollView, Class hookedClass)
{
  struct objc_super superclassReceiver = {scrollView, class_getSuperclass(hookedClass)};
  ((void (*)(struct objc_super *, SEL))objc_msgSendSuper)(&superclassReceiver, @selector(didMoveToWindow));
}

static void hookDidMoveToWindow(Class hookedClass, VOLScrollViewWindowChangeHandler handler)
{
  SEL selector = @selector(didMoveToWindow);
  Method resolvedMethod = class_getInstanceMethod(hookedClass, selector);
  IMP previousImplementation = method_getImplementation(resolvedMethod);
  __block IMP ownImplementation = NULL;
  IMP hookImplementation = imp_implementationWithBlock(^(UIScrollView *scrollView) {
    if (ownImplementation != NULL) {
      ((void (*)(id, SEL))ownImplementation)(scrollView, selector);
    } else {
      runSuperclassDidMoveToWindow(scrollView, hookedClass);
    }
    handler(scrollView);
  });
  BOOL wasMethodInherited =
      class_addMethod(hookedClass, selector, hookImplementation, method_getTypeEncoding(resolvedMethod));
  if (!wasMethodInherited) {
    ownImplementation = previousImplementation;
    method_setImplementation(resolvedMethod, hookImplementation);
  }
}

@implementation VOLScrollViewWindowHook

+ (BOOL)installOnClassNamed:(NSString *)className handler:(VOLScrollViewWindowChangeHandler)handler
{
  Class hookedClass = NSClassFromString(className);
  if (hookedClass == Nil || ![hookedClass isSubclassOfClass:UIScrollView.class]) {
    return NO;
  }
  @synchronized(self) {
    if (hookedClasses == nil) {
      hookedClasses = [NSMutableSet set];
    }
    if (![hookedClasses containsObject:hookedClass]) {
      hookDidMoveToWindow(hookedClass, [handler copy]);
      [hookedClasses addObject:hookedClass];
    }
  }
  return YES;
}

@end
