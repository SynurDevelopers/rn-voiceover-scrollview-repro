import React from 'react';
import { TextInput, View, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';
import { KeyboardExtendedInput } from 'react-native-external-keyboard';
import { useAreKeyboardFocusWrappersEnabled } from './KeyboardFocusWrappersContext';

export type FocusableTextInputProps = TextInputProps & {
  /** Layout for the element that sits in the parent: the library wrapper when wrapped. */
  containerStyle?: StyleProp<ViewStyle>;
};

export function FocusableTextInput({ containerStyle, ...textInputProps }: FocusableTextInputProps) {
  const areWrappersEnabled = useAreKeyboardFocusWrappersEnabled();

  if (areWrappersEnabled) {
    return <KeyboardExtendedInput containerStyle={containerStyle} {...textInputProps} />;
  }
  return (
    <View style={containerStyle}>
      <TextInput {...textInputProps} />
    </View>
  );
}
