import { NativeModule, requireOptionalNativeModule } from 'expo';

export const VOICE_OVER_RECORD_EVENT = 'onVoiceOverRecord';

export type ScreenFrame = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type HostViewDescription = {
  className: string;
  isInWindow: boolean;
  isHidden: boolean;
  effectiveAlpha: number;
  viewControllerClass: string | null;
  isViewControllerVisible: boolean | null;
  keyboardFocusWrapperClass: string | null;
};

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
