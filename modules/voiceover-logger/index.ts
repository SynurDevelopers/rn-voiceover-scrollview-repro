import { NativeModule, requireOptionalNativeModule } from 'expo';

export const VOICE_OVER_RECORD_EVENT = 'onVoiceOverRecord';

export type ScreenFrame = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type ViewPlacement = {
  isInWindow: boolean;
  isHidden: boolean;
  viewControllerClass: string | null;
  isViewControllerVisible: boolean | null;
};

export type HostViewDescription = ViewPlacement & {
  className: string;
  effectiveAlpha: number;
  keyboardFocusWrapperClass: string | null;
};

export type ScrollViewIdentity = {
  testID: string | null;
  nativeID: string | null;
  identifierDepth: number | null;
};

export type EdgeInsets = {
  top: number;
  left: number;
  bottom: number;
  right: number;
};

export type ScrollViewGeometry = {
  contentOffset: { x: number; y: number };
  contentSize: { width: number; height: number };
  bounds: ScreenFrame;
  contentInset: EdgeInsets;
  adjustedContentInset: EdgeInsets;
  contentInsetAdjustmentBehavior: string;
};

export type ScrollGeometryProperty = 'contentOffset' | 'contentSize' | 'bounds' | 'contentInset';

export type FocusedElementDescription = {
  className: string;
  label: string | null;
  value: string | null;
  hint: string | null;
  traitsHex: string;
  identifier: string | null;
  frame: ScreenFrame | null;
  hostView: HostViewDescription | null;
};

export type AccessibilityEventTargetView = ViewPlacement & {
  className: string;
  testID: string | null;
  accessibilityLabel: string | null;
  enclosingScrollView: (ScrollViewIdentity & { className: string }) | null;
};

export type VoiceOverNativeRecord =
  | {
      kind: 'focus';
      timestampMs: number;
      assistiveTechnology: string | null;
      element: FocusedElementDescription | null;
    }
  | {
      kind: 'announcement';
      timestampMs: number;
      announcement: string | null;
      wasSuccessful: boolean;
    }
  | {
      kind: 'voiceOverStatus';
      timestampMs: number;
      isVoiceOverRunning: boolean;
    }
  | {
      kind: 'scrollStatusQuery';
      timestampMs: number;
      scrollView: ScrollViewIdentity;
      placement: ViewPlacement;
      geometry: ScrollViewGeometry;
      isVoiceOverFocusInside: boolean;
      callerFrames: string[];
    }
  | {
      kind: 'scrollViewWindow';
      timestampMs: number;
      event: 'attach' | 'detach';
      scrollView: ScrollViewIdentity;
      placement: ViewPlacement;
      geometry: ScrollViewGeometry;
      isScrollStatusProbeInstalled: boolean;
    }
  | {
      kind: 'scrollGeometry';
      timestampMs: number;
      scrollView: ScrollViewIdentity;
      changedProperties: ScrollGeometryProperty[];
      geometry: ScrollViewGeometry;
    }
  | {
      kind: 'scrollProbeInstall';
      timestampMs: number;
      hookedClassName: string;
      isInstalled: boolean;
    }
  | {
      kind: 'accessibilityEventPost';
      timestampMs: number;
      reactTag: number;
      eventType: string;
      postedNotification: string | null;
      view: AccessibilityEventTargetView | null;
    }
  | {
      kind: 'accessibilityEventHookInstall';
      timestampMs: number;
      hookedMethod: string;
      isInstalled: boolean;
    };

export type AccessibilityTraitMasks = Readonly<Record<string, string>>;

type VoiceOverLoggerEvents = {
  [VOICE_OVER_RECORD_EVENT]: (record: VoiceOverNativeRecord) => void;
};

export declare class VoiceOverLoggerNativeModule extends NativeModule<VoiceOverLoggerEvents> {
  readonly traitMasks: AccessibilityTraitMasks;
  nowMs(): number;
}

export const VoiceOverLogger =
  requireOptionalNativeModule<VoiceOverLoggerNativeModule>('VoiceOverLogger');
