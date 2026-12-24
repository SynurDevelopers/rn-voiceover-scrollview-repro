import {
  FOCUS_RESTORE_CAUSE_WINDOW_MS,
  isFocusRestoreCause,
  shouldRecordNavigationCause,
  type NavigationCause,
} from '../src/debug/focusRestoreTimeline';
import { formatVoiceOverRecord, type VoiceOverTimelineRecord } from '../src/debug/voiceOverLog';

const NO_TRAIT_MASKS = {};

const TAB_PRESS_CAUSE: NavigationCause = {
  navigator: 'tabs',
  eventName: 'tabPress',
  routeName: '(groceries)',
  timestampMs: 1000,
};

const ROOT_STACK_POP_CAUSE: NavigationCause = {
  navigator: 'root-stack',
  eventName: 'beforeRemove',
  routeName: 'shopping-history',
  timestampMs: 1000,
};

describe('formatVoiceOverRecord for focus-restore records', () => {
  it.each<[VoiceOverTimelineRecord, string]>([
    [
      { kind: 'focusRestore', timestampMs: 1000, screenId: 'groceries', phase: 'waiting' },
      '[VO 1000.0ms] focusRestore screen=groceries phase=waiting',
    ],
    [
      { kind: 'focusRestore', timestampMs: 1200, screenId: 'groceries', phase: 'timerFired' },
      '[VO 1200.0ms] focusRestore screen=groceries phase=timerFired',
    ],
    [
      {
        kind: 'focusRestore',
        timestampMs: 1200.2,
        screenId: 'groceries',
        phase: 'targetResolved',
        nativeTag: 412,
      },
      '[VO 1200.2ms] focusRestore screen=groceries phase=targetResolved tag=412',
    ],
    [
      {
        kind: 'focusRestore',
        timestampMs: 1200.3,
        screenId: 'settings',
        phase: 'targetResolved',
        nativeTag: null,
      },
      '[VO 1200.3ms] focusRestore screen=settings phase=targetResolved tag=null',
    ],
    [
      { kind: 'focusRestore', timestampMs: 1200.4, screenId: 'groceries', phase: 'sendFocus' },
      '[VO 1200.4ms] focusRestore screen=groceries phase=sendFocus',
    ],
    [
      {
        kind: 'focusRestore',
        timestampMs: 1216.7,
        screenId: 'groceries',
        phase: 'placeholderUnmount',
      },
      '[VO 1216.7ms] focusRestore screen=groceries phase=placeholderUnmount',
    ],
    [
      { kind: 'focusRestore', timestampMs: 1100, screenId: 'groceries', phase: 'cancelled' },
      '[VO 1100.0ms] focusRestore screen=groceries phase=cancelled',
    ],
  ])('prints %o as one line', (record, expectedLine) => {
    expect(formatVoiceOverRecord(record, NO_TRAIT_MASKS)).toBe(expectedLine);
  });

  it.each<[NavigationCause | null, number, string]>([
    [
      TAB_PRESS_CAUSE,
      1018.4,
      'trigger=tab cause=tabs/tabPress/(groceries) causeAge=18.4ms',
    ],
    [
      ROOT_STACK_POP_CAUSE,
      1032,
      'trigger=stackReturn cause=root-stack/beforeRemove/shopping-history causeAge=32.0ms',
    ],
    [
      TAB_PRESS_CAUSE,
      1000 + FOCUS_RESTORE_CAUSE_WINDOW_MS + 1,
      'trigger=unknown cause=tabs/tabPress/(groceries) causeAge=1501.0ms',
    ],
    [null, 1000, 'trigger=unknown cause=-'],
  ])(
    'names the trigger of a placeholder mount from the latest navigation cause %o',
    (navigationCause, timestampMs, expectedFields) => {
      const record: VoiceOverTimelineRecord = {
        kind: 'focusRestore',
        timestampMs,
        screenId: 'groceries',
        phase: 'placeholderMount',
        navigationCause,
      };

      expect(formatVoiceOverRecord(record, NO_TRAIT_MASKS)).toBe(
        `[VO ${timestampMs.toFixed(1)}ms] focusRestore screen=groceries phase=placeholderMount ${expectedFields}`
      );
    }
  );
});

describe('isFocusRestoreCause', () => {
  it.each<[Parameters<typeof isFocusRestoreCause>, boolean]>([
    [['tabs', 'tabPress', null], true],
    [['tabs', 'focus', null], false],
    [['root-stack', 'beforeRemove', null], true],
    [['groceries-stack', 'transitionStart', true], true],
    [['groceries-stack', 'transitionStart', false], false],
    [['settings-stack', 'focus', null], false],
  ])('treats %o as a cause: %s', (navigationEvent, isCause) => {
    expect(isFocusRestoreCause(...navigationEvent)).toBe(isCause);
  });
});

describe('shouldRecordNavigationCause', () => {
  it('records tabs/focus as a fallback tab cause when no recent cause exists (JumpToTabButton)', () => {
    expect(shouldRecordNavigationCause(null, 'tabs', 'focus', null, 2000)).toBe(true);
    expect(
      shouldRecordNavigationCause(
        TAB_PRESS_CAUSE,
        'tabs',
        'focus',
        null,
        TAB_PRESS_CAUSE.timestampMs + FOCUS_RESTORE_CAUSE_WINDOW_MS + 1
      )
    ).toBe(true);
  });

  it('preserves a fresh tabPress or stackReturn cause when tabs/focus follows right after', () => {
    expect(shouldRecordNavigationCause(TAB_PRESS_CAUSE, 'tabs', 'focus', null, 1020)).toBe(false);
    expect(shouldRecordNavigationCause(ROOT_STACK_POP_CAUSE, 'tabs', 'focus', null, 1020)).toBe(
      false
    );
  });
});
