import React, { createContext, useContext } from 'react';
import { DEFAULT_KEYBOARD_FOCUS_WRAPPERS } from '../../state/groceryReducer';

const KeyboardFocusWrappersContext = createContext<boolean>(DEFAULT_KEYBOARD_FOCUS_WRAPPERS);

type KeyboardFocusWrappersProviderProps = {
  isEnabled: boolean;
  children: React.ReactNode;
};

export function KeyboardFocusWrappersProvider({
  isEnabled,
  children,
}: KeyboardFocusWrappersProviderProps) {
  return (
    <KeyboardFocusWrappersContext.Provider value={isEnabled}>
      {children}
    </KeyboardFocusWrappersContext.Provider>
  );
}

export function useAreKeyboardFocusWrappersEnabled(): boolean {
  return useContext(KeyboardFocusWrappersContext);
}
