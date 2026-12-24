import { AccessibilityInfo } from 'react-native';
import { renderHook } from '@testing-library/react-native';
import type { FocusedElementDescription } from '../modules/voiceover-logger';
import {
  createFocusRestorePlaceholderLifecycleRef,
  createListEngineLifecycleRef,
  createStackTimelineListeners,
  createTabTimelineListeners,
  decodeAccessibilityTraits,
  formatVoiceOverRecord,
  logKeyboardFocusWrappersSetting,
  useVoiceOverTimeline,
  type VoiceOverTimelineRecord,
} from '../src/debug/voiceOverLog';

const TRAIT_MASKS = {
  button: '1',
  staticText: '40',
  adjustable: '1000',
  header: '10000',
};

const DETACHED_BACK_BUTTON: FocusedElementDescription = {
  className: '_UIButtonBarButton',
  label: 'Settings',
  value: null,
  hint: null,
  traitsHex: '1',
  identifier: null,
  frame: { x: 8.4, y: 47.2, width: 96.6, height: 44 },
  hostView: {
    className: '_UIButtonBarButton',
    isInWindow: false,
    isHidden: false,
    effectiveAlpha: 1,
    viewControllerClass: 'RNSScreen',
    isViewControllerVisible: false,
    keyboardFocusWrapperClass: null,
  },
};

const STALE_BACK_BUTTON_FOCUS: VoiceOverTimelineRecord = {
  kind: 'focus',
  timestampMs: 12345.64,
  assistiveTechnology: 'UIAccessibilityNotificationVoiceOverIdentifier',
  element: DETACHED_BACK_BUTTON,
};

describe('decodeAccessibilityTraits', () => {
  it('names every set trait bit in ascending bit order', () => {
    expect(decodeAccessibilityTraits('10041', TRAIT_MASKS)).toEqual([
      'button',
      'staticText',
      'header',
    ]);
  });

  it('reports bits without a known name as one hex remainder', () => {
    expect(decodeAccessibilityTraits('200001001', TRAIT_MASKS)).toEqual([
      'button',
      'adjustable',
      '0x200000000',
    ]);
  });

  it('returns no names when no trait bit is set', () => {
    expect(decodeAccessibilityTraits('0', TRAIT_MASKS)).toEqual([]);
  });
});

describe('formatVoiceOverRecord', () => {
  it('prints a focus on a detached view with its window, controller, and frame evidence', () => {
    expect(formatVoiceOverRecord(STALE_BACK_BUTTON_FOCUS, TRAIT_MASKS)).toBe(
      '[VO 12345.6ms] focus label="Settings" traits=button class=_UIButtonBarButton ' +
        'frame=(8,47 97x44) inWindow=false hidden=false alpha=1.00 vc=RNSScreen vcVisible=false ' +
        'kbWrapper=none by=VoiceOver'
    );
  });

  it('prints value, hint, testID, host view class, and enclosing library view for a non-view element', () => {
    const record: VoiceOverTimelineRecord = {
      kind: 'focus',
      timestampMs: 20,
      assistiveTechnology: null,
      element: {
        className: 'UIAccessibilityElement',
        label: 'Say "hi"',
        value: '3 of 18',
        hint: 'Double tap to open',
        traitsHex: '10000',
        identifier: 'groceries-flash-list',
        frame: null,
        hostView: {
          className: 'RCTParagraphComponentView',
          isInWindow: true,
          isHidden: false,
          effectiveAlpha: 0.5,
          viewControllerClass: null,
          isViewControllerVisible: null,
          keyboardFocusWrapperClass: 'RNCEKVExternalKeyboardView',
        },
      },
    };

    expect(formatVoiceOverRecord(record, TRAIT_MASKS)).toBe(
      '[VO 20.0ms] focus label="Say \\"hi\\"" value="3 of 18" hint="Double tap to open" ' +
        'id=groceries-flash-list traits=header class=UIAccessibilityElement ' +
        'view=RCTParagraphComponentView inWindow=true hidden=false alpha=0.50 vc=- vcVisible=- ' +
        'kbWrapper=RNCEKVExternalKeyboardView'
    );
  });

  it('prints view=none when the focused element has no owning view', () => {
    const record: VoiceOverTimelineRecord = {
      kind: 'focus',
      timestampMs: 1,
      assistiveTechnology: null,
      element: { ...DETACHED_BACK_BUTTON, label: null, traitsHex: '0', frame: null, hostView: null },
    };

    expect(formatVoiceOverRecord(record, TRAIT_MASKS)).toBe(
      '[VO 1.0ms] focus label=- traits=none class=_UIButtonBarButton view=none'
    );
  });

  it('prints element=none when the notification carries no focused element', () => {
    expect(
      formatVoiceOverRecord(
        { kind: 'focus', timestampMs: 2, assistiveTechnology: null, element: null },
        TRAIT_MASKS
      )
    ).toBe('[VO 2.0ms] focus element=none');
  });

  it.each<[VoiceOverTimelineRecord, string]>([
    [
      {
        kind: 'navigation',
        timestampMs: 100,
        navigator: 'settings-stack',
        eventName: 'transitionStart',
        routeName: 'repro-guide',
        isClosing: true,
        keyboardFocusWrappers: true,
      },
      '[VO 100.0ms] nav settings-stack transitionStart route=repro-guide closing=true wrappers=on',
    ],
    [
      {
        kind: 'navigation',
        timestampMs: 101,
        navigator: 'tabs',
        eventName: 'tabPress',
        routeName: '(groceries)',
        isClosing: null,
        keyboardFocusWrappers: false,
      },
      '[VO 101.0ms] nav tabs tabPress route=(groceries) wrappers=off',
    ],
    [
      { kind: 'announcement', timestampMs: 102, announcement: 'Settings', wasSuccessful: true },
      '[VO 102.0ms] announce "Settings" success=true',
    ],
    [
      { kind: 'announcement', timestampMs: 103, announcement: null, wasSuccessful: false },
      '[VO 103.0ms] announce - success=false',
    ],
    [
      { kind: 'voiceOverStatus', timestampMs: 104, isVoiceOverRunning: true },
      '[VO 104.0ms] voiceOver running=true',
    ],
    [
      { kind: 'screenReader', timestampMs: 105, isEnabled: false },
      '[VO 105.0ms] screenReader enabled=false',
    ],
    [
      { kind: 'listEngine', timestampMs: 106, engine: 'flashlist', phase: 'mount' },
      '[VO 106.0ms] listEngine flashlist mount',
    ],
    [
      { kind: 'keyboardFocusWrappers', timestampMs: 107, isEnabled: false },
      '[VO 107.0ms] setting keyboardFocusWrappers=off',
    ],
  ])('prints %o as one line', (record, expectedLine) => {
    expect(formatVoiceOverRecord(record, TRAIT_MASKS)).toBe(expectedLine);
  });
});

describe('without the VoiceOverLogger native module (Jest, builds without the pod)', () => {
  it('attaches no navigation listeners or list engine refs', () => {
    expect(createTabTimelineListeners()).toBeUndefined();
    expect(createStackTimelineListeners('groceries-stack')).toBeUndefined();
    expect(createListEngineLifecycleRef('scrollview')).toBeUndefined();
    expect(createFocusRestorePlaceholderLifecycleRef('groceries')).toBeUndefined();
  });

  it('prints nothing when the keyboard focus wrappers setting changes', () => {
    const consoleLogSpy = jest.spyOn(console, 'log').mockImplementation(() => undefined);

    logKeyboardFocusWrappersSetting(false);

    expect(consoleLogSpy).not.toHaveBeenCalled();
    consoleLogSpy.mockRestore();
  });

  it('subscribes to nothing and logs nothing when the timeline hook mounts', async () => {
    const addListenerSpy = jest.spyOn(AccessibilityInfo, 'addEventListener');
    const consoleLogSpy = jest.spyOn(console, 'log').mockImplementation(() => undefined);

    const { unmount } = await renderHook(() => useVoiceOverTimeline());
    await unmount();

    expect(addListenerSpy).not.toHaveBeenCalled();
    expect(consoleLogSpy).not.toHaveBeenCalled();
    addListenerSpy.mockRestore();
    consoleLogSpy.mockRestore();
  });
});

describe('with the VoiceOverLogger native module present', () => {
  type NativeRecordListener = (record: VoiceOverTimelineRecord) => void;

  function loadTimelineWithFakeNativeModule() {
    const nativeListeners: NativeRecordListener[] = [];
    const removeNativeSubscription = jest.fn();
    const fakeNativeModule = {
      traitMasks: TRAIT_MASKS,
      nowMs: () => 500,
      addListener: (_eventName: string, listener: NativeRecordListener) => {
        nativeListeners.push(listener);
        return { remove: removeNativeSubscription };
      },
    };
    jest.doMock('../modules/voiceover-logger', () => ({
      VOICE_OVER_RECORD_EVENT: 'onVoiceOverRecord',
      VoiceOverLogger: fakeNativeModule,
    }));
    let timeline!: typeof import('../src/debug/voiceOverLog');
    let isolatedRenderHook!: typeof renderHook;
    jest.isolateModules(() => {
      timeline = require('../src/debug/voiceOverLog');
      isolatedRenderHook = require('@testing-library/react-native/pure').renderHook;
    });
    return { timeline, isolatedRenderHook, nativeListeners, removeNativeSubscription };
  }

  let consoleLogSpy: jest.SpyInstance;

  beforeEach(() => {
    consoleLogSpy = jest.spyOn(console, 'log').mockImplementation(() => undefined);
  });

  afterEach(() => {
    consoleLogSpy.mockRestore();
    jest.dontMock('../modules/voiceover-logger');
  });

  it('logs stack transitions with the route name and closing flag on the native clock', () => {
    const { timeline } = loadTimelineWithFakeNativeModule();
    const listenersForRoute = timeline.createStackTimelineListeners('settings-stack');

    listenersForRoute?.({ route: { name: 'repro-guide' } }).transitionStart?.({
      data: { closing: true },
    });

    expect(consoleLogSpy).toHaveBeenCalledWith(
      '[VO 500.0ms] nav settings-stack transitionStart route=repro-guide closing=true wrappers=on'
    );
  });

  it('logs a keyboard focus wrappers change and tags later navigation records with it', () => {
    const { timeline } = loadTimelineWithFakeNativeModule();
    const listenersForRoute = timeline.createTabTimelineListeners();

    timeline.logKeyboardFocusWrappersSetting(false);
    listenersForRoute?.({ route: { name: '(groceries)' } }).tabPress?.({});

    expect(consoleLogSpy.mock.calls).toEqual([
      ['[VO 500.0ms] setting keyboardFocusWrappers=off'],
      ['[VO 500.0ms] nav tabs tabPress route=(groceries) wrappers=off'],
    ]);
  });

  it('logs list engine mount and unmount through the ref callback cleanup', () => {
    const { timeline } = loadTimelineWithFakeNativeModule();
    const unmountLogger = timeline.createListEngineLifecycleRef('flashlist')?.({});

    unmountLogger?.();

    expect(consoleLogSpy.mock.calls).toEqual([
      ['[VO 500.0ms] listEngine flashlist mount'],
      ['[VO 500.0ms] listEngine flashlist unmount'],
    ]);
  });

  it('logs a focus-restore placeholder mount with the latest navigation cause, then its unmount', () => {
    const { timeline } = loadTimelineWithFakeNativeModule();
    const tabListenersForRoute = timeline.createTabTimelineListeners();
    tabListenersForRoute?.({ route: { name: '(groceries)' } }).tabPress?.({});
    tabListenersForRoute?.({ route: { name: '(groceries)' } }).focus?.({});
    consoleLogSpy.mockClear();

    const unmountLogger = timeline.createFocusRestorePlaceholderLifecycleRef('groceries')?.({});
    unmountLogger?.();

    expect(consoleLogSpy.mock.calls).toEqual([
      [
        '[VO 500.0ms] focusRestore screen=groceries phase=placeholderMount trigger=tab ' +
          'cause=tabs/tabPress/(groceries) causeAge=0.0ms',
      ],
      ['[VO 500.0ms] focusRestore screen=groceries phase=placeholderUnmount'],
    ]);
  });

  it('logs focus-restore steps and an unresolved target on the native clock', () => {
    const { timeline } = loadTimelineWithFakeNativeModule();

    timeline.logFocusRestorePhase('settings', 'timerFired');
    timeline.logFocusRestoreTargetResolved('settings', null);

    expect(consoleLogSpy.mock.calls).toEqual([
      ['[VO 500.0ms] focusRestore screen=settings phase=timerFired'],
      ['[VO 500.0ms] focusRestore screen=settings phase=targetResolved tag=null'],
    ]);
  });

  it('forwards native records to the console and removes both subscriptions on unmount', async () => {
    const { timeline, isolatedRenderHook, nativeListeners, removeNativeSubscription } =
      loadTimelineWithFakeNativeModule();
    const { AccessibilityInfo: isolatedAccessibilityInfo } = jest.requireActual('react-native');
    const removeScreenReaderSubscription = jest.fn();
    jest
      .spyOn(isolatedAccessibilityInfo, 'addEventListener')
      .mockReturnValue({ remove: removeScreenReaderSubscription });

    const { unmount } = await isolatedRenderHook(() => timeline.useVoiceOverTimeline());
    nativeListeners[0](STALE_BACK_BUTTON_FOCUS);
    await unmount();

    expect(consoleLogSpy).toHaveBeenCalledWith(
      formatVoiceOverRecord(STALE_BACK_BUTTON_FOCUS, TRAIT_MASKS)
    );
    expect(removeNativeSubscription).toHaveBeenCalledTimes(1);
    expect(removeScreenReaderSubscription).toHaveBeenCalledTimes(1);
  });

  it('is a complete no-op when __DEV__ is false even when the native module is present', () => {
    const globalWithDev = globalThis as unknown as { __DEV__: boolean };
    const previousDev = globalWithDev.__DEV__;
    globalWithDev.__DEV__ = false;
    try {
      const { timeline } = loadTimelineWithFakeNativeModule();
      expect(timeline.createTabTimelineListeners()).toBeUndefined();
      expect(timeline.createStackTimelineListeners('root-stack')).toBeUndefined();
      expect(timeline.createListEngineLifecycleRef('flashlist')).toBeUndefined();
      timeline.logKeyboardFocusWrappersSetting(false);
      timeline.logFocusRestorePhase('groceries', 'waiting');
      expect(consoleLogSpy).not.toHaveBeenCalled();
    } finally {
      globalWithDev.__DEV__ = previousDev;
    }
  });
});
