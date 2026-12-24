import type {
  AccessibilityEventTargetView,
  VoiceOverNativeRecord,
} from '../../modules/voiceover-logger';
import {
  MISSING_VALUE,
  describeViewController,
  describeWindowState,
  joinFields,
} from './timelineFields';

export type AccessibilityEventPostRecord = Extract<
  VoiceOverNativeRecord,
  { kind: 'accessibilityEventPost' | 'accessibilityEventHookInstall' }
>;

export function describeAccessibilityEventPostRecord(record: AccessibilityEventPostRecord): string {
  switch (record.kind) {
    case 'accessibilityEventPost':
      return joinFields([
        `a11yEventPost tag=${record.reactTag} type=${record.eventType}`,
        `posts=${record.postedNotification ?? 'none'}`,
        record.view === null ? 'view=nil' : describeTargetView(record.view),
      ]);
    case 'accessibilityEventHookInstall':
      return `a11yEventHook hook=${record.hookedMethod} installed=${record.isInstalled}`;
  }
}

function describeTargetView(view: AccessibilityEventTargetView): string {
  const { enclosingScrollView } = view;
  return joinFields([
    `view=${view.className}`,
    `id=${view.testID ?? MISSING_VALUE}`,
    `label=${view.accessibilityLabel === null ? MISSING_VALUE : JSON.stringify(view.accessibilityLabel)}`,
    describeWindowState(view),
    describeViewController(view),
    enclosingScrollView === null
      ? 'scrollView=none'
      : joinFields([
          `scrollView=${enclosingScrollView.className}`,
          `scrollViewId=${enclosingScrollView.testID ?? MISSING_VALUE}`,
          enclosingScrollView.identifierDepth === null
            ? null
            : `scrollViewIdDepth=${enclosingScrollView.identifierDepth}`,
        ]),
  ]);
}
