import React, { useRef } from 'react';
import { AccessibilityInfo, View } from 'react-native';
import { act, render } from '@testing-library/react-native';
import { logFocusRestorePhase, logFocusRestoreTargetResolved } from '../src/debug/voiceOverLog';
import {
  FOCUS_RESTORE_DELAY_MS,
  FocusRestorePlaceholder,
  useScreenFocusRestore,
} from '../src/hooks/useScreenFocusRestore';

jest.mock('../src/debug/voiceOverLog', () => ({
  createFocusRestorePlaceholderLifecycleRef: jest.fn(),
  logFocusRestorePhase: jest.fn(),
  logFocusRestoreTargetResolved: jest.fn(),
}));

type NavListener = () => void;
const listeners: Record<string, Set<NavListener>> = {
  focus: new Set(),
  blur: new Set(),
};
let mockIsFocused = true;

function emitNavEvent(event: 'focus' | 'blur') {
  mockIsFocused = event === 'focus';
  listeners[event].forEach((cb) => cb());
}

const mockNavigation = {
  isFocused: () => mockIsFocused,
  addListener: (event: 'focus' | 'blur', cb: NavListener) => {
    listeners[event].add(cb);
    return () => {
      listeners[event].delete(cb);
    };
  },
};

jest.mock('expo-router', () => ({
  useNavigation: () => mockNavigation,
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
    mockIsFocused = true;
    listeners.focus.clear();
    listeners.blur.clear();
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

  it('re-runs the 200ms placeholder and focus-send sequence when the screen blurs and focuses again', async () => {
    const sendSpy = jest
      .spyOn(AccessibilityInfo, 'sendAccessibilityEvent')
      .mockImplementation(() => {});

    const { getByTestId, queryByTestId } = await render(<Harness enabled />);
    await act(async () => {
      jest.advanceTimersByTime(FOCUS_RESTORE_DELAY_MS);
    });
    expect(sendSpy).toHaveBeenCalledTimes(1);

    await act(async () => {
      emitNavEvent('blur');
      emitNavEvent('focus');
    });
    expect(getByTestId('demo-focus-restore-placeholder')).toBeTruthy();

    await act(async () => {
      jest.advanceTimersByTime(FOCUS_RESTORE_DELAY_MS);
    });
    expect(queryByTestId('demo-focus-restore-placeholder')).toBeNull();
    expect(sendSpy).toHaveBeenCalledTimes(2);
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

  it('logs waiting, timer fired, the resolved target, and the sent focus in that order', async () => {
    jest.spyOn(AccessibilityInfo, 'sendAccessibilityEvent').mockImplementation(() => {});
    const loggedSteps: string[] = [];
    jest
      .mocked(logFocusRestorePhase)
      .mockImplementation((screenId, phase) => loggedSteps.push(`${screenId}:${phase}`));
    jest
      .mocked(logFocusRestoreTargetResolved)
      .mockImplementation((screenId, target) =>
        loggedSteps.push(`${screenId}:targetResolved:${target === null ? 'null' : 'view'}`)
      );

    await render(<Harness enabled />);
    await act(async () => {
      jest.advanceTimersByTime(FOCUS_RESTORE_DELAY_MS);
    });

    expect(loggedSteps).toEqual([
      'demo:waiting',
      'demo:timerFired',
      'demo:targetResolved:view',
      'demo:sendFocus',
    ]);
  });

  it('logs cancelled, and sends no focus, when the screen blurs before the timer fires', async () => {
    const sendSpy = jest
      .spyOn(AccessibilityInfo, 'sendAccessibilityEvent')
      .mockImplementation(() => {});

    await render(<Harness enabled />);
    await act(async () => {
      emitNavEvent('blur');
      jest.advanceTimersByTime(FOCUS_RESTORE_DELAY_MS);
    });

    expect(jest.mocked(logFocusRestorePhase).mock.calls).toEqual([
      ['demo', 'waiting'],
      ['demo', 'cancelled'],
    ]);
    expect(sendSpy).not.toHaveBeenCalled();
  });

  it('does not steal focus when enabled flips from false to true while already focused', async () => {
    const sendSpy = jest
      .spyOn(AccessibilityInfo, 'sendAccessibilityEvent')
      .mockImplementation(() => {});

    const { rerender, queryByTestId } = await render(<Harness enabled={false} />);
    await rerender(<Harness enabled />);

    expect(queryByTestId('demo-focus-restore-placeholder')).toBeNull();
    await act(async () => {
      jest.advanceTimersByTime(FOCUS_RESTORE_DELAY_MS);
    });
    expect(sendSpy).not.toHaveBeenCalled();

    // Still runs on the next blur -> focus navigation return
    await act(async () => {
      emitNavEvent('blur');
      emitNavEvent('focus');
    });
    await act(async () => {
      jest.advanceTimersByTime(FOCUS_RESTORE_DELAY_MS);
    });
    expect(sendSpy).toHaveBeenCalledTimes(1);
  });
});
