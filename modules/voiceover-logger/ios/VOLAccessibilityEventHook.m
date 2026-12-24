#import "VOLAccessibilityEventHook.h"

#import <objc/message.h>
#import <objc/runtime.h>

static NSString *const VOLMountingManagerClassName = @"RCTMountingManager";
// The "Accessbility" misspelling is React Native's own selector name (RCTMountingManager.mm, 0.86.3).
static NSString *const VOLDispatchSelectorName = @"synchronouslyDispatchAccessbilityEventOnUIThread:eventType:";
static NSString *const VOLComponentViewRegistrySelectorName = @"componentViewRegistry";
static NSString *const VOLFindComponentViewSelectorName = @"findComponentViewWithTag:";

static BOOL isHookInstalled;

static UIView *_Nullable componentViewForTag(id mountingManager, NSInteger reactTag)
{
  SEL registrySelector = NSSelectorFromString(VOLComponentViewRegistrySelectorName);
  if (![mountingManager respondsToSelector:registrySelector]) {
    return nil;
  }
  id registry = ((id (*)(id, SEL))objc_msgSend)(mountingManager, registrySelector);
  SEL findSelector = NSSelectorFromString(VOLFindComponentViewSelectorName);
  if (![registry respondsToSelector:findSelector]) {
    return nil;
  }
  id componentView = ((id (*)(id, SEL, int32_t))objc_msgSend)(registry, findSelector, (int32_t)reactTag);
  return [componentView isKindOfClass:UIView.class] ? componentView : nil;
}

static void hookDispatch(Class mountingManagerClass, SEL selector, VOLAccessibilityEventHandler handler)
{
  Method resolvedMethod = class_getInstanceMethod(mountingManagerClass, selector);
  IMP originalImplementation = method_getImplementation(resolvedMethod);
  IMP hookImplementation = imp_implementationWithBlock(^(id mountingManager, NSInteger reactTag, NSString *eventType) {
    ((void (*)(id, SEL, NSInteger, NSString *))originalImplementation)(mountingManager, selector, reactTag, eventType);
    handler(reactTag, eventType ?: @"", componentViewForTag(mountingManager, reactTag));
  });
  BOOL wasMethodInherited = class_addMethod(
      mountingManagerClass, selector, hookImplementation, method_getTypeEncoding(resolvedMethod));
  if (!wasMethodInherited) {
    method_setImplementation(resolvedMethod, hookImplementation);
  }
}

@implementation VOLAccessibilityEventHook

+ (NSString *)hookedMethodDescription
{
  return [NSString stringWithFormat:@"-[%@ %@]", VOLMountingManagerClassName, VOLDispatchSelectorName];
}

+ (BOOL)installWithHandler:(VOLAccessibilityEventHandler)handler
{
  Class mountingManagerClass = NSClassFromString(VOLMountingManagerClassName);
  SEL selector = NSSelectorFromString(VOLDispatchSelectorName);
  if (mountingManagerClass == Nil || ![mountingManagerClass instancesRespondToSelector:selector]) {
    return NO;
  }
  @synchronized(self) {
    if (!isHookInstalled) {
      hookDispatch(mountingManagerClass, selector, [handler copy]);
      isHookInstalled = YES;
    }
  }
  return YES;
}

@end
