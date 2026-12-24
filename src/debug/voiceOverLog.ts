import { useEffect } from 'react';
import { AccessibilityInfo, findNodeHandle, type HostInstance } from 'react-native';
import {
  VOICE_OVER_RECORD_EVENT,
  VoiceOverLogger,
  type AccessibilityTraitMasks,
  type FocusedElementDescription,
  type HostViewDescription,
  type VoiceOverLoggerNativeModule,
  type VoiceOverNativeRecord,
} from '../../modules/voiceover-logger';
import { DEFAULT_KEYBOARD_FOCUS_WRAPPERS, type ListEngine } from '../state/groceryReducer';
import { describeAccessibilityEventPostRecord } from './accessibilityEventPostFormat';
import {
  describeFocusRestoreRecord,
  shouldRecordNavigationCause,
  type FocusRestoreRecord,
  type FocusRestoreStepPhase,
  type NavigationCause,
  type NavigatorTimelineName,
} from './focusRestoreTimeline';
import { describeScrollViewProbeRecord } from './scrollViewProbeFormat';
import {
  MISSING_VALUE,
  describeViewController,
  describeWindowState,
  joinFields,
} from './timelineFields';

export type VoiceOverTimelineRecord =
  | VoiceOverNativeRecord
  | {
      kind: 'navigation';
      timestampMs: number;
      navigator: NavigatorTimelineName;
      eventName: string;
      routeName: string;
      isClosing: boolean | null;
      keyboardFocusWrappers: boolean;
    }
  | { kind: 'screenReader'; timestampMs: number; isEnabled: boolean }
  | { kind: 'listEngine'; timestampMs: number; engine: ListEngine; phase: 'mount' | 'unmount' }
  | { kind: 'keyboardFocusWrappers'; timestampMs: number; isEnabled: boolean }
  | FocusRestoreRecord;

type NavigationTimelineListener = (event: { data?: unknown }) => void;

type NavigationTimelineListenersForRoute<EventName extends string> = (props: {
  route: { name: string };
}) => Partial<Record<EventName, NavigationTimelineListener>>;

const TAB_TIMELINE_EVENTS = ['tabPress', 'focus', 'blur'] as const;
const STACK_TIMELINE_EVENTS = [
  'transitionStart',
  'transitionEnd',
  'focus',
  'blur',
  'beforeRemove',
] as const;

const ASSISTIVE_TECHNOLOGY_PREFIX = 'UIAccessibilityNotification';
const ASSISTIVE_TECHNOLOGY_SUFFIX = 'Identifier';

const timelineLogger: VoiceOverLoggerNativeModule | null = __DEV__ ? VoiceOverLogger : null;

// react-native 0.86.3 RendererProxy.d.ts types findNodeHandle for class components only; the Fabric
// renderer it calls also resolves host instances (ReactNativeElement.__nativeTag).
const findHostInstanceNativeTag = findNodeHandle as unknown as (
  hostInstance: HostInstance
) => number | null;

let keyboardFocusWrappersForTimeline = DEFAULT_KEYBOARD_FOCUS_WRAPPERS;
let latestNavigationCause: NavigationCause | null = null;

export function decodeAccessibilityTraits(
  traitsHex: string,
  traitMasks: AccessibilityTraitMasks
): string[] {
  const traits = BigInt(`0x${traitsHex}`);
  const knownTraits = Object.entries(traitMasks).map(([name, maskHex]) => ({
    name,
    mask: BigInt(`0x${maskHex}`),
  }));
  const knownTraitsInBitOrder = [...knownTraits].sort((left, right) =>
    left.mask < right.mask ? -1 : 1
  );
  const setTraits = knownTraitsInBitOrder.filter(({ mask }) => (traits & mask) !== BigInt(0));
  const knownBits = setTraits.reduce((bits, { mask }) => bits | mask, BigInt(0));
  const unnamedBits = traits & ~knownBits;
  const names = setTraits.map(({ name }) => name);
  return unnamedBits === BigInt(0) ? names : [...names, `0x${unnamedBits.toString(16)}`];
}

export function formatVoiceOverRecord(
  record: VoiceOverTimelineRecord,
  traitMasks: AccessibilityTraitMasks
): string {
  return `[VO ${record.timestampMs.toFixed(1)}ms] ${describeRecord(record, traitMasks)}`;
}

function describeRecord(
  record: VoiceOverTimelineRecord,
  traitMasks: AccessibilityTraitMasks
): string {
  switch (record.kind) {
    case 'focus':
      return describeFocus(record.element, record.assistiveTechnology, traitMasks);
    case 'announcement':
      return `announce ${quoteOrDash(record.announcement)} success=${record.wasSuccessful}`;
    case 'voiceOverStatus':
      return `voiceOver running=${record.isVoiceOverRunning}`;
    case 'screenReader':
      return `screenReader enabled=${record.isEnabled}`;
    case 'listEngine':
      return `listEngine ${record.engine} ${record.phase}`;
    case 'keyboardFocusWrappers':
      return `setting keyboardFocusWrappers=${describeOnOff(record.isEnabled)}`;
    case 'focusRestore':
      return describeFocusRestoreRecord(record);
    case 'navigation':
      return joinFields([
        `nav ${record.navigator} ${record.eventName}`,
        `route=${record.routeName}`,
        record.isClosing === null ? null : `closing=${record.isClosing}`,
        `wrappers=${describeOnOff(record.keyboardFocusWrappers)}`,
      ]);
    case 'scrollStatusQuery':
    case 'scrollViewWindow':
    case 'scrollGeometry':
    case 'scrollProbeInstall':
      return describeScrollViewProbeRecord(record);
    case 'accessibilityEventPost':
    case 'accessibilityEventHookInstall':
      return describeAccessibilityEventPostRecord(record);
  }
}

function describeFocus(
  element: FocusedElementDescription | null,
  assistiveTechnology: string | null,
  traitMasks: AccessibilityTraitMasks
): string {
  if (!element) {
    return 'focus element=none';
  }
  const traitNames = decodeAccessibilityTraits(element.traitsHex, traitMasks);
  return joinFields([
    'focus',
    `label=${quoteOrDash(element.label)}`,
    element.value === null ? null : `value=${JSON.stringify(element.value)}`,
    element.hint === null ? null : `hint=${JSON.stringify(element.hint)}`,
    element.identifier === null ? null : `id=${element.identifier}`,
    `traits=${traitNames.length > 0 ? traitNames.join(',') : 'none'}`,
    `class=${element.className}`,
    describeHostViewClass(element),
    element.frame === null
      ? null
      : `frame=(${Math.round(element.frame.x)},${Math.round(element.frame.y)} ` +
        `${Math.round(element.frame.width)}x${Math.round(element.frame.height)})`,
    element.hostView === null ? null : describeHostViewState(element.hostView),
    assistiveTechnology === null ? null : `by=${shortenAssistiveTechnology(assistiveTechnology)}`,
  ]);
}

function describeHostViewClass(element: FocusedElementDescription): string | null {
  if (element.hostView === null) {
    return 'view=none';
  }
  return element.hostView.className === element.className
    ? null
    : `view=${element.hostView.className}`;
}

function describeHostViewState(hostView: HostViewDescription): string {
  return joinFields([
    describeWindowState(hostView),
    `alpha=${hostView.effectiveAlpha.toFixed(2)}`,
    describeViewController(hostView),
    `kbWrapper=${hostView.keyboardFocusWrapperClass ?? 'none'}`,
  ]);
}

function shortenAssistiveTechnology(identifier: string): string {
  return identifier.replace(ASSISTIVE_TECHNOLOGY_PREFIX, '').replace(ASSISTIVE_TECHNOLOGY_SUFFIX, '');
}

function describeOnOff(isOn: boolean): string {
  return isOn ? 'on' : 'off';
}

function quoteOrDash(text: string | null): string {
  return text === null ? MISSING_VALUE : JSON.stringify(text);
}

function printRecord(logger: VoiceOverLoggerNativeModule, record: VoiceOverTimelineRecord): void {
  console.log(formatVoiceOverRecord(record, logger.traitMasks));
}

function readClosingFlag(eventData: unknown): boolean | null {
  if (typeof eventData === 'object' && eventData !== null && 'closing' in eventData) {
    return typeof eventData.closing === 'boolean' ? eventData.closing : null;
  }
  return null;
}

function createNavigationTimelineListeners<EventName extends string>(
  navigator: NavigatorTimelineName,
  eventNames: readonly EventName[]
): NavigationTimelineListenersForRoute<EventName> | undefined {
  const logger = timelineLogger;
  if (!logger) {
    return undefined;
  }
  return ({ route }) =>
    Object.fromEntries(
      eventNames.map((eventName) => [
        eventName,
        (event: { data?: unknown }) => {
          const timestampMs = logger.nowMs();
          const isClosing = readClosingFlag(event.data);
          if (shouldRecordNavigationCause(latestNavigationCause, navigator, eventName, isClosing, timestampMs)) {
            latestNavigationCause = { navigator, eventName, routeName: route.name, timestampMs };
          }
          printRecord(logger, {
            kind: 'navigation',
            timestampMs,
            navigator,
            eventName,
            routeName: route.name,
            isClosing,
            keyboardFocusWrappers: keyboardFocusWrappersForTimeline,
          });
        },
      ])
    ) as Partial<Record<EventName, NavigationTimelineListener>>;
}

export function createTabTimelineListeners() {
  return createNavigationTimelineListeners('tabs', TAB_TIMELINE_EVENTS);
}

export function createStackTimelineListeners(
  navigator: Exclude<NavigatorTimelineName, 'tabs'>
) {
  return createNavigationTimelineListeners(navigator, STACK_TIMELINE_EVENTS);
}

export function createListEngineLifecycleRef(
  engine: ListEngine
): ((mountedList: unknown) => () => void) | undefined {
  const logger = timelineLogger;
  if (!logger) {
    return undefined;
  }
  const logPhase = (phase: 'mount' | 'unmount') =>
    printRecord(logger, { kind: 'listEngine', timestampMs: logger.nowMs(), engine, phase });
  return () => {
    logPhase('mount');
    return () => logPhase('unmount');
  };
}

export function logKeyboardFocusWrappersSetting(isEnabled: boolean): void {
  keyboardFocusWrappersForTimeline = isEnabled;
  const logger = timelineLogger;
  if (!logger) {
    return;
  }
  printRecord(logger, { kind: 'keyboardFocusWrappers', timestampMs: logger.nowMs(), isEnabled });
}

export function logFocusRestorePhase(screenId: string, phase: FocusRestoreStepPhase): void {
  const logger = timelineLogger;
  if (!logger) {
    return;
  }
  printRecord(logger, { kind: 'focusRestore', timestampMs: logger.nowMs(), screenId, phase });
}

export function logFocusRestoreTargetResolved(
  screenId: string,
  target: HostInstance | null
): void {
  const logger = timelineLogger;
  if (!logger) {
    return;
  }
  printRecord(logger, {
    kind: 'focusRestore',
    timestampMs: logger.nowMs(),
    screenId,
    phase: 'targetResolved',
    nativeTag: target === null ? null : findHostInstanceNativeTag(target),
  });
}

export function createFocusRestorePlaceholderLifecycleRef(
  screenId: string
): ((mountedPlaceholder: unknown) => () => void) | undefined {
  const logger = timelineLogger;
  if (!logger) {
    return undefined;
  }
  return () => {
    printRecord(logger, {
      kind: 'focusRestore',
      timestampMs: logger.nowMs(),
      screenId,
      phase: 'placeholderMount',
      navigationCause: latestNavigationCause,
    });
    return () =>
      printRecord(logger, {
        kind: 'focusRestore',
        timestampMs: logger.nowMs(),
        screenId,
        phase: 'placeholderUnmount',
      });
  };
}

export function useVoiceOverTimeline(): void {
  useEffect(() => {
    const logger = timelineLogger;
    if (!logger) {
      return undefined;
    }
    const nativeSubscription = logger.addListener(VOICE_OVER_RECORD_EVENT, (record) =>
      printRecord(logger, record)
    );
    const screenReaderSubscription = AccessibilityInfo.addEventListener(
      'screenReaderChanged',
      (isEnabled) =>
        printRecord(logger, { kind: 'screenReader', timestampMs: logger.nowMs(), isEnabled })
    );
    return () => {
      nativeSubscription.remove();
      screenReaderSubscription.remove();
    };
  }, []);
}
