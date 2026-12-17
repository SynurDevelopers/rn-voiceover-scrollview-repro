import React, { useCallback, useState } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { logFocusRestoreEvent } from '../debug/voiceOverLog';

export const FOCUS_RESTORE_DELAY_MS = 200;

export type FocusRestoreTarget = Parameters<typeof AccessibilityInfo.sendAccessibilityEvent>[0];

export interface ScreenFocusRestoreOptions {
  screenId: string;
  enabled: boolean;
  targetRef: React.RefObject<FocusRestoreTarget | null>;
}

/**
 * Mirrors an app-wide focus-restore pattern on screen visibility changes
 * (tab switches and stack pops):
 * 1. Marks the screen waiting so a full-screen accessible empty-label
 *    placeholder captures VoiceOver's immediate screen-change focus silently.
 * 2. ~200ms later, sends AccessibilityInfo.sendAccessibilityEvent(target, 'focus')
 *    (UIAccessibilityLayoutChangedNotification on iOS) and unmounts the placeholder.
 */
export function useScreenFocusRestore({
  screenId,
  enabled,
  targetRef,
}: ScreenFocusRestoreOptions): { isWaiting: boolean } {
  const [isWaiting, setIsWaiting] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (!enabled) {
        setIsWaiting(false);
        return undefined;
      }

      setIsWaiting(true);
      logFocusRestoreEvent(screenId, 'waiting', null);

      const timer = setTimeout(() => {
        const target = targetRef.current;
        setIsWaiting(false);
        if (target && typeof AccessibilityInfo.sendAccessibilityEvent === 'function') {
          AccessibilityInfo.sendAccessibilityEvent(target, 'focus');
        }
        logFocusRestoreEvent(screenId, 'sendFocus', target !== null);
      }, FOCUS_RESTORE_DELAY_MS);

      return () => {
        clearTimeout(timer);
        setIsWaiting(false);
      };
    }, [enabled, screenId, targetRef])
  );

  return { isWaiting };
}

export function FocusRestorePlaceholder({
  visible,
  screenId,
}: {
  visible: boolean;
  screenId: string;
}) {
  if (!visible) {
    return null;
  }

  return (
    <View
      style={[StyleSheet.absoluteFill, styles.placeholder]}
      accessible
      accessibilityLabel=""
      pointerEvents="none"
      testID={`${screenId}-focus-restore-placeholder`}
    />
  );
}

const styles = StyleSheet.create({
  placeholder: {
    zIndex: 100,
  },
});
