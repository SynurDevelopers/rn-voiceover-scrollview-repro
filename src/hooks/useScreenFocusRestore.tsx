import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import { useNavigation } from 'expo-router';
import {
  createFocusRestorePlaceholderLifecycleRef,
  logFocusRestorePhase,
  logFocusRestoreTargetResolved,
} from '../debug/voiceOverLog';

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
 *
 * Uses useNavigation() directly rather than expo-router's useFocusEffect because
 * useFocusEffect gates on useOptionalNavigation(), which can stay null when a tab
 * screen mounts during the initial root redirect.
 */
export function useScreenFocusRestore({
  screenId,
  enabled,
  targetRef,
}: ScreenFocusRestoreOptions): { isWaiting: boolean } {
  const navigation = useNavigation();
  const [isWaiting, setIsWaiting] = useState(false);
  const hasEvaluatedInitialMountRef = useRef(false);

  useEffect(() => {
    const isInitialMount = !hasEvaluatedInitialMountRef.current;
    hasEvaluatedInitialMountRef.current = true;

    if (!enabled || typeof navigation?.addListener !== 'function') {
      setIsWaiting(false);
      return undefined;
    }

    let isFocused = false;
    let hasTimerFired = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const clearPending = (logCancellation: boolean) => {
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
      if (logCancellation && isFocused && !hasTimerFired) {
        logFocusRestorePhase(screenId, 'cancelled');
      }
      setIsWaiting(false);
    };

    const startRestore = () => {
      if (isFocused) {
        return;
      }
      isFocused = true;
      hasTimerFired = false;
      setIsWaiting(true);
      logFocusRestorePhase(screenId, 'waiting');

      timer = setTimeout(() => {
        timer = null;
        hasTimerFired = true;
        logFocusRestorePhase(screenId, 'timerFired');
        const target = targetRef.current;
        logFocusRestoreTargetResolved(screenId, target);
        setIsWaiting(false);
        if (target && typeof AccessibilityInfo.sendAccessibilityEvent === 'function') {
          AccessibilityInfo.sendAccessibilityEvent(target, 'focus');
          logFocusRestorePhase(screenId, 'sendFocus');
        }
      }, FOCUS_RESTORE_DELAY_MS);
    };

    const handleBlur = () => {
      clearPending(true);
      isFocused = false;
    };

    if (typeof navigation.isFocused === 'function' && navigation.isFocused()) {
      if (isInitialMount) {
        startRestore();
      } else {
        // Already focused (e.g. user toggled the switch on Settings): keep focus on the control.
        isFocused = true;
      }
    }

    const unsubscribeFocus = navigation.addListener('focus', startRestore);
    const unsubscribeBlur = navigation.addListener('blur', handleBlur);

    return () => {
      clearPending(true);
      isFocused = false;
      unsubscribeFocus();
      unsubscribeBlur();
    };
  }, [enabled, navigation, screenId, targetRef]);

  return { isWaiting };
}

export function FocusRestorePlaceholder({
  visible,
  screenId,
}: {
  visible: boolean;
  screenId: string;
}) {
  const logPlaceholderLifecycle = useMemo(
    () => createFocusRestorePlaceholderLifecycleRef(screenId),
    [screenId]
  );

  if (!visible) {
    return null;
  }

  return (
    <View
      ref={logPlaceholderLifecycle}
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
