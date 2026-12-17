import React from 'react';
import { Pressable, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import { KeyboardExtendedPressable } from 'react-native-external-keyboard';
import { useAreKeyboardFocusWrappersEnabled } from './KeyboardFocusWrappersContext';

type KeyboardOwnedCallbackName = 'onFocus' | 'onBlur' | 'onPress' | 'onLongPress' | 'onPressIn' | 'onPressOut';

export type FocusablePressableProps = Omit<PressableProps, KeyboardOwnedCallbackName> & {
  /** Also fired by Space or Return on a hardware keyboard when the library wraps the control. */
  onPress?: () => void;
  /** Layout for the element that sits in the parent: the library view when wrapped. */
  containerStyle?: StyleProp<ViewStyle>;
  /** Ref to the underlying Pressable host view for AccessibilityInfo.sendAccessibilityEvent. */
  focusTargetRef?: React.RefObject<View | null>;
  /** Optional react-native-external-keyboard tab-stop order id. */
  orderId?: string;
};

export function FocusablePressable({
  containerStyle,
  focusTargetRef,
  orderId,
  ...pressableProps
}: FocusablePressableProps) {
  const areWrappersEnabled = useAreKeyboardFocusWrappersEnabled();

  if (areWrappersEnabled) {
    return (
      <KeyboardExtendedPressable
        containerStyle={containerStyle}
        componentRef={focusTargetRef}
        orderId={orderId}
        {...pressableProps}
      />
    );
  }
  if (containerStyle) {
    return (
      <View style={containerStyle}>
        <Pressable ref={focusTargetRef} {...pressableProps} />
      </View>
    );
  }
  return <Pressable ref={focusTargetRef} {...pressableProps} />;
}
