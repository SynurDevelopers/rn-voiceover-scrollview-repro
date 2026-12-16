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
};

export function FocusablePressable({ containerStyle, ...pressableProps }: FocusablePressableProps) {
  const areWrappersEnabled = useAreKeyboardFocusWrappersEnabled();

  if (areWrappersEnabled) {
    return <KeyboardExtendedPressable containerStyle={containerStyle} {...pressableProps} />;
  }
  if (containerStyle) {
    return (
      <View style={containerStyle}>
        <Pressable {...pressableProps} />
      </View>
    );
  }
  return <Pressable {...pressableProps} />;
}
