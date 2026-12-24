import React from 'react';
import { View, type ViewProps } from 'react-native';
import { KeyboardFocusGroup } from 'react-native-external-keyboard';
import { useAreKeyboardFocusWrappersEnabled } from './KeyboardFocusWrappersContext';

type KeyboardFocusCallbackName = 'onFocus' | 'onBlur';

export function FocusGroup(viewProps: Omit<ViewProps, KeyboardFocusCallbackName>) {
  const areWrappersEnabled = useAreKeyboardFocusWrappersEnabled();

  return areWrappersEnabled ? <KeyboardFocusGroup {...viewProps} /> : <View {...viewProps} />;
}
