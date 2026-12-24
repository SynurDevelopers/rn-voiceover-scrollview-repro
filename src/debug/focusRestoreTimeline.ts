import { MISSING_VALUE, joinFields } from './timelineFields';

export const FOCUS_RESTORE_CAUSE_WINDOW_MS = 1500;

export type NavigatorTimelineName = 'root-stack' | 'tabs' | 'groceries-stack' | 'settings-stack';

export type NavigationCause = {
  navigator: NavigatorTimelineName;
  eventName: string;
  routeName: string;
  timestampMs: number;
};

export type FocusRestoreStepPhase = 'waiting' | 'timerFired' | 'sendFocus' | 'cancelled';

export type FocusRestoreRecord = {
  kind: 'focusRestore';
  timestampMs: number;
  screenId: string;
} & (
  | { phase: FocusRestoreStepPhase | 'placeholderUnmount' }
  | { phase: 'placeholderMount'; navigationCause: NavigationCause | null }
  | { phase: 'targetResolved'; nativeTag: number | null }
);

type FocusRestoreTrigger = 'tab' | 'stackReturn' | 'unknown';

export function isFocusRestoreCause(
  navigator: NavigatorTimelineName,
  eventName: string,
  isClosing: boolean | null
): boolean {
  if (navigator === 'tabs') {
    return eventName === 'tabPress';
  }
  return eventName === 'beforeRemove' || (eventName === 'transitionStart' && isClosing === true);
}

export function shouldRecordNavigationCause(
  previousCause: NavigationCause | null,
  navigator: NavigatorTimelineName,
  eventName: string,
  isClosing: boolean | null,
  timestampMs: number
): boolean {
  if (isFocusRestoreCause(navigator, eventName, isClosing)) {
    return true;
  }
  if (navigator === 'tabs' && eventName === 'focus') {
    const hasFreshCause =
      previousCause !== null && timestampMs - previousCause.timestampMs <= FOCUS_RESTORE_CAUSE_WINDOW_MS;
    return !hasFreshCause;
  }
  return false;
}

export function describeFocusRestoreRecord(record: FocusRestoreRecord): string {
  const prefix = `focusRestore screen=${record.screenId} phase=${record.phase}`;
  switch (record.phase) {
    case 'placeholderMount':
      return joinFields([prefix, ...describeNavigationCause(record.navigationCause, record.timestampMs)]);
    case 'targetResolved':
      return `${prefix} tag=${record.nativeTag ?? 'null'}`;
    default:
      return prefix;
  }
}

function describeNavigationCause(cause: NavigationCause | null, timestampMs: number): string[] {
  if (cause === null) {
    return ['trigger=unknown', `cause=${MISSING_VALUE}`];
  }
  const causeAgeMs = timestampMs - cause.timestampMs;
  return [
    `trigger=${classifyTrigger(cause, causeAgeMs)}`,
    `cause=${cause.navigator}/${cause.eventName}/${cause.routeName}`,
    `causeAge=${causeAgeMs.toFixed(1)}ms`,
  ];
}

function classifyTrigger(cause: NavigationCause, causeAgeMs: number): FocusRestoreTrigger {
  if (causeAgeMs > FOCUS_RESTORE_CAUSE_WINDOW_MS) {
    return 'unknown';
  }
  return cause.navigator === 'tabs' ? 'tab' : 'stackReturn';
}
