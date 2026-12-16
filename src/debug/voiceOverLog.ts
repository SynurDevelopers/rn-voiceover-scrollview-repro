import { useEffect } from 'react';
import { AccessibilityInfo } from 'react-native';
import {
  VOICE_OVER_RECORD_EVENT,
  VoiceOverLogger,
  type AccessibilityTraitMasks,
  type FocusedElementDescription,
  type HostViewDescription,
  type VoiceOverLoggerNativeModule,
  type VoiceOverNativeRecord,
} from '../../modules/voiceover-logger';
import type { ListEngine } from '../state/groceryReducer';

export type NavigatorTimelineName = 'tabs' | 'groceries-stack' | 'settings-stack';

export type VoiceOverTimelineRecord =
  | VoiceOverNativeRecord
  | {
      kind: 'navigation';
      timestampMs: number;
      navigator: NavigatorTimelineName;
      eventName: string;
      routeName: string;
      isClosing: boolean | null;
    }
  | { kind: 'screenReader'; timestampMs: number; isEnabled: boolean }
  | { kind: 'listEngine'; timestampMs: number; engine: ListEngine; phase: 'mount' | 'unmount' };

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
const MISSING_VALUE = '-';

const timelineLogger: VoiceOverLoggerNativeModule | null = __DEV__ ? VoiceOverLogger : null;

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
    case 'navigation':
      return joinFields([
        `nav ${record.navigator} ${record.eventName}`,
        `route=${record.routeName}`,
        record.isClosing === null ? null : `closing=${record.isClosing}`,
      ]);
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
    `inWindow=${hostView.isInWindow}`,
    `hidden=${hostView.isHidden}`,
    `alpha=${hostView.effectiveAlpha.toFixed(2)}`,
    `vc=${hostView.viewControllerClass ?? MISSING_VALUE}`,
    `vcVisible=${hostView.isViewControllerVisible ?? MISSING_VALUE}`,
  ]);
}

function shortenAssistiveTechnology(identifier: string): string {
  return identifier.replace(ASSISTIVE_TECHNOLOGY_PREFIX, '').replace(ASSISTIVE_TECHNOLOGY_SUFFIX, '');
}

function quoteOrDash(text: string | null): string {
  return text === null ? MISSING_VALUE : JSON.stringify(text);
}

function joinFields(fields: (string | null)[]): string {
  return fields.filter((field): field is string => field !== null).join(' ');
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
        (event: { data?: unknown }) =>
          printRecord(logger, {
            kind: 'navigation',
            timestampMs: logger.nowMs(),
            navigator,
            eventName,
            routeName: route.name,
            isClosing: readClosingFlag(event.data),
          }),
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
