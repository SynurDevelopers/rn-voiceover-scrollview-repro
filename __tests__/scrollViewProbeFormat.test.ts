import { formatVoiceOverRecord, type VoiceOverTimelineRecord } from '../src/debug/voiceOverLog';

const NO_TRAIT_MASKS = {};

describe('formatVoiceOverRecord for scroll view probe records', () => {
  const GROCERIES_SCROLL_VIEW = {
    testID: 'groceries-scroll-view',
    nativeID: null,
    identifierDepth: 1,
  };

  const VISIBLE_PLACEMENT = {
    isInWindow: true,
    isHidden: false,
    viewControllerClass: 'RNSScreen',
    isViewControllerVisible: true,
  };

  const RETURNED_LIST_GEOMETRY = {
    contentOffset: { x: 0, y: -91.333 },
    contentSize: { width: 375, height: 1240.5 },
    bounds: { x: 0, y: -91.333, width: 375, height: 667 },
    contentInset: { top: 0, left: 0, bottom: 0, right: 0 },
    adjustedContentInset: { top: 91.333, left: 0, bottom: 34, right: 0 },
    contentInsetAdjustmentBehavior: 'automatic',
  };

  it('prints a scroll status query on one line with its caller frames on indented lines', () => {
    const record: VoiceOverTimelineRecord = {
      kind: 'scrollStatusQuery',
      timestampMs: 82811.94,
      scrollView: GROCERIES_SCROLL_VIEW,
      placement: VISIBLE_PLACEMENT,
      geometry: RETURNED_LIST_GEOMETRY,
      isVoiceOverFocusInside: false,
      callerFrames: [
        '2   UIKit   0x00000001a0c1d1e0 -[UIScrollViewAccessibility _accessibilityDelegateScrollStatus] + 120',
        '3   UIKit   0x00000001a0c1d348 -[UIScrollViewAccessibility _accessibilityScrollStatus] + 84',
      ],
    };

    expect(formatVoiceOverRecord(record, NO_TRAIT_MASKS)).toBe(
      '[VO 82811.9ms] scrollStatusQuery id=groceries-scroll-view idDepth=1 ' +
        'inWindow=true hidden=false vc=RNSScreen vcVisible=true focusInside=false ' +
        'offset=(0,-91.3) size=375x1240.5 bounds=(0,-91.3 375x667) inset=t0,l0,b0,r0 ' +
        'adjusted=t91.3,l0,b34,r0 adjust=automatic\n' +
        '    2   UIKit   0x00000001a0c1d1e0 -[UIScrollViewAccessibility _accessibilityDelegateScrollStatus] + 120\n' +
        '    3   UIKit   0x00000001a0c1d348 -[UIScrollViewAccessibility _accessibilityScrollStatus] + 84'
    );
  });

  it('prints a nativeID, an unidentified scroll view, and a missing view controller', () => {
    const record: VoiceOverTimelineRecord = {
      kind: 'scrollStatusQuery',
      timestampMs: 5,
      scrollView: { testID: null, nativeID: 'notes-list', identifierDepth: 3 },
      placement: {
        isInWindow: false,
        isHidden: true,
        viewControllerClass: null,
        isViewControllerVisible: null,
      },
      geometry: RETURNED_LIST_GEOMETRY,
      isVoiceOverFocusInside: true,
      callerFrames: [],
    };

    expect(formatVoiceOverRecord(record, NO_TRAIT_MASKS)).toBe(
      '[VO 5.0ms] scrollStatusQuery id=- nativeID=notes-list idDepth=3 ' +
        'inWindow=false hidden=true vc=- vcVisible=- focusInside=true ' +
        'offset=(0,-91.3) size=375x1240.5 bounds=(0,-91.3 375x667) inset=t0,l0,b0,r0 ' +
        'adjusted=t91.3,l0,b34,r0 adjust=automatic'
    );
  });

  it.each<[VoiceOverTimelineRecord, string]>([
    [
      {
        kind: 'scrollViewWindow',
        timestampMs: 81870.2,
        event: 'attach',
        scrollView: GROCERIES_SCROLL_VIEW,
        placement: VISIBLE_PLACEMENT,
        geometry: RETURNED_LIST_GEOMETRY,
        isScrollStatusProbeInstalled: true,
      },
      '[VO 81870.2ms] scrollView attach id=groceries-scroll-view idDepth=1 probe=on ' +
        'inWindow=true hidden=false vc=RNSScreen vcVisible=true ' +
        'offset=(0,-91.3) size=375x1240.5 bounds=(0,-91.3 375x667) inset=t0,l0,b0,r0 ' +
        'adjusted=t91.3,l0,b34,r0 adjust=automatic',
    ],
    [
      {
        kind: 'scrollViewWindow',
        timestampMs: 9,
        event: 'detach',
        scrollView: { testID: null, nativeID: null, identifierDepth: null },
        placement: { ...VISIBLE_PLACEMENT, isInWindow: false, isViewControllerVisible: false },
        geometry: { ...RETURNED_LIST_GEOMETRY, contentInsetAdjustmentBehavior: 'never' },
        isScrollStatusProbeInstalled: false,
      },
      '[VO 9.0ms] scrollView detach id=- probe=off ' +
        'inWindow=false hidden=false vc=RNSScreen vcVisible=false ' +
        'offset=(0,-91.3) size=375x1240.5 bounds=(0,-91.3 375x667) inset=t0,l0,b0,r0 ' +
        'adjusted=t91.3,l0,b34,r0 adjust=never',
    ],
    [
      {
        kind: 'scrollGeometry',
        timestampMs: 81871.25,
        scrollView: GROCERIES_SCROLL_VIEW,
        changedProperties: ['contentOffset', 'bounds'],
        geometry: RETURNED_LIST_GEOMETRY,
      },
      '[VO 81871.3ms] scrollGeometry id=groceries-scroll-view idDepth=1 ' +
        'changed=contentOffset,bounds ' +
        'offset=(0,-91.3) size=375x1240.5 bounds=(0,-91.3 375x667) inset=t0,l0,b0,r0 ' +
        'adjusted=t91.3,l0,b34,r0 adjust=automatic',
    ],
    [
      {
        kind: 'scrollProbeInstall',
        timestampMs: 3,
        hookedClassName: 'RCTEnhancedScrollView',
        isInstalled: true,
      },
      '[VO 3.0ms] scrollProbe hook=RCTEnhancedScrollView installed=true',
    ],
  ])('prints %o as one line', (record, expectedLine) => {
    expect(formatVoiceOverRecord(record, NO_TRAIT_MASKS)).toBe(expectedLine);
  });
});
