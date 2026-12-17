import React, { useRef } from 'react';
import { AccessibilityInfo, View } from 'react-native';
import { act, render } from '@testing-library/react-native';
import {
  FOCUS_RESTORE_DELAY_MS,
  FocusRestorePlaceholder,
  useScreenFocusRestore,
} from '../src/hooks/useScreenFocusRestore';

jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => void | (() => void)) => {
    const react = require('react');
    react.useEffect(effect, [effect]);
  },
}));

function Harness({ enabled }: { enabled: boolean }) {
  const targetRef = useRef<View | null>(null);
  const { isWaiting } = useScreenFocusRestore({
    screenId: 'demo',
    enabled,
    targetRef,
  });

  return (
    <View>
      <FocusRestorePlaceholder visible={isWaiting} screenId="demo" />
      <View ref={targetRef} testID="demo-target" />
    </View>
  );
}

describe('useScreenFocusRestore', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.clearAllMocks();
    jest.restoreAllMocks();
  });

  it('mounts a silent accessible placeholder on focus, then sends a focus event and removes it after 200ms', async () => {
    const sendSpy = jest
      .spyOn(AccessibilityInfo, 'sendAccessibilityEvent')
      .mockImplementation(() => {});

    const { getByTestId, queryByTestId } = await render(<Harness enabled />);

    const placeholder = getByTestId('demo-focus-restore-placeholder');
    expect(placeholder.props.accessible).toBe(true);
    expect(placeholder.props.accessibilityLabel).toBe('');
    expect(sendSpy).not.toHaveBeenCalled();

    await act(async () => {
      jest.advanceTimersByTime(FOCUS_RESTORE_DELAY_MS);
    });

    expect(queryByTestId('demo-focus-restore-placeholder')).toBeNull();
    expect(sendSpy).toHaveBeenCalledTimes(1);
    expect(sendSpy).toHaveBeenCalledWith(expect.anything(), 'focus');
  });

  it('does not mount placeholder or send focus when disabled', async () => {
    const sendSpy = jest
      .spyOn(AccessibilityInfo, 'sendAccessibilityEvent')
      .mockImplementation(() => {});

    const { queryByTestId } = await render(<Harness enabled={false} />);
    expect(queryByTestId('demo-focus-restore-placeholder')).toBeNull();

    await act(async () => {
      jest.advanceTimersByTime(FOCUS_RESTORE_DELAY_MS);
    });

    expect(sendSpy).not.toHaveBeenCalled();
  });
});
