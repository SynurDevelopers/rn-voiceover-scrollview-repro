import type { AccessibilityEventTargetView } from '../modules/voiceover-logger';
import { formatVoiceOverRecord, type VoiceOverTimelineRecord } from '../src/debug/voiceOverLog';

const NO_TRAIT_MASKS = {};

const FIRST_GROCERY_ROW: AccessibilityEventTargetView = {
  className: 'RCTViewComponentView',
  testID: 'grocery-row-milk',
  accessibilityLabel: 'Milk, 2 cartons',
  isInWindow: true,
  isHidden: false,
  viewControllerClass: 'RNSScreen',
  isViewControllerVisible: true,
  enclosingScrollView: {
    className: 'RCTEnhancedScrollView',
    testID: 'groceries-flash-list',
    nativeID: null,
    identifierDepth: 1,
  },
};

function focusPost(view: AccessibilityEventTargetView | null): VoiceOverTimelineRecord {
  return {
    kind: 'accessibilityEventPost',
    timestampMs: 1201.06,
    reactTag: 412,
    eventType: 'focus',
    postedNotification: 'LayoutChanged',
    view,
  };
}

describe('formatVoiceOverRecord for React Native accessibility event posts', () => {
  it('prints the posted view, its screen state, and the scroll view it sits in', () => {
    expect(formatVoiceOverRecord(focusPost(FIRST_GROCERY_ROW), NO_TRAIT_MASKS)).toBe(
      '[VO 1201.1ms] a11yEventPost tag=412 type=focus posts=LayoutChanged ' +
        'view=RCTViewComponentView id=grocery-row-milk label="Milk, 2 cartons" ' +
        'inWindow=true hidden=false vc=RNSScreen vcVisible=true ' +
        'scrollView=RCTEnhancedScrollView scrollViewId=groceries-flash-list scrollViewIdDepth=1'
    );
  });

  it('prints dashes for a view without testID or label, outside any scroll view', () => {
    const detachedView: AccessibilityEventTargetView = {
      ...FIRST_GROCERY_ROW,
      testID: null,
      accessibilityLabel: null,
      isInWindow: false,
      viewControllerClass: null,
      isViewControllerVisible: null,
      enclosingScrollView: null,
    };

    expect(formatVoiceOverRecord(focusPost(detachedView), NO_TRAIT_MASKS)).toBe(
      '[VO 1201.1ms] a11yEventPost tag=412 type=focus posts=LayoutChanged ' +
        'view=RCTViewComponentView id=- label=- inWindow=false hidden=false vc=- vcVisible=- ' +
        'scrollView=none'
    );
  });

  it('prints a scroll view without any identified ancestor as scrollViewId=-', () => {
    const rowInAnonymousList: AccessibilityEventTargetView = {
      ...FIRST_GROCERY_ROW,
      enclosingScrollView: {
        className: 'RCTEnhancedScrollView',
        testID: null,
        nativeID: null,
        identifierDepth: null,
      },
    };

    expect(formatVoiceOverRecord(focusPost(rowInAnonymousList), NO_TRAIT_MASKS)).toContain(
      'scrollView=RCTEnhancedScrollView scrollViewId=-'
    );
  });

  it('prints view=nil when no component view has the tag (UIKit then gets a nil focus argument)', () => {
    expect(formatVoiceOverRecord(focusPost(null), NO_TRAIT_MASKS)).toBe(
      '[VO 1201.1ms] a11yEventPost tag=412 type=focus posts=LayoutChanged view=nil'
    );
  });

  it('prints posts=none for an event type React Native does not post on iOS', () => {
    const record: VoiceOverTimelineRecord = {
      kind: 'accessibilityEventPost',
      timestampMs: 5,
      reactTag: 9,
      eventType: 'viewHoverEnter',
      postedNotification: null,
      view: null,
    };

    expect(formatVoiceOverRecord(record, NO_TRAIT_MASKS)).toBe(
      '[VO 5.0ms] a11yEventPost tag=9 type=viewHoverEnter posts=none view=nil'
    );
  });

  it('prints the hook install line', () => {
    const record: VoiceOverTimelineRecord = {
      kind: 'accessibilityEventHookInstall',
      timestampMs: 3,
      hookedMethod:
        '-[RCTMountingManager synchronouslyDispatchAccessbilityEventOnUIThread:eventType:]',
      isInstalled: true,
    };

    expect(formatVoiceOverRecord(record, NO_TRAIT_MASKS)).toBe(
      '[VO 3.0ms] a11yEventHook ' +
        'hook=-[RCTMountingManager synchronouslyDispatchAccessbilityEventOnUIThread:eventType:] ' +
        'installed=true'
    );
  });
});
