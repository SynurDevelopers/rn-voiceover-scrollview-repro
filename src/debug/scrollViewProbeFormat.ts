import type {
  EdgeInsets,
  ScrollViewGeometry,
  ScrollViewIdentity,
  VoiceOverNativeRecord,
} from '../../modules/voiceover-logger';
import {
  MISSING_VALUE,
  describeViewController,
  describeWindowState,
  joinFields,
} from './timelineFields';

export type ScrollViewProbeRecord = Extract<
  VoiceOverNativeRecord,
  { kind: 'scrollStatusQuery' | 'scrollViewWindow' | 'scrollGeometry' | 'scrollProbeInstall' }
>;

const CALLER_FRAME_INDENT = '    ';

export function describeScrollViewProbeRecord(record: ScrollViewProbeRecord): string {
  switch (record.kind) {
    case 'scrollStatusQuery':
      return [
        joinFields([
          'scrollStatusQuery',
          describeIdentity(record.scrollView),
          describeWindowState(record.placement),
          describeViewController(record.placement),
          `focusInside=${record.isVoiceOverFocusInside}`,
          describeGeometry(record.geometry),
        ]),
        ...record.callerFrames.map((frame) => `${CALLER_FRAME_INDENT}${frame}`),
      ].join('\n');
    case 'scrollViewWindow':
      return joinFields([
        `scrollView ${record.event}`,
        describeIdentity(record.scrollView),
        `probe=${record.isScrollStatusProbeInstalled ? 'on' : 'off'}`,
        describeWindowState(record.placement),
        describeViewController(record.placement),
        describeGeometry(record.geometry),
      ]);
    case 'scrollGeometry':
      return joinFields([
        'scrollGeometry',
        describeIdentity(record.scrollView),
        `changed=${record.changedProperties.join(',')}`,
        describeGeometry(record.geometry),
      ]);
    case 'scrollProbeInstall':
      return `scrollProbe hook=${record.hookedClassName} installed=${record.isInstalled}`;
  }
}

function describeIdentity(identity: ScrollViewIdentity): string {
  return joinFields([
    `id=${identity.testID ?? MISSING_VALUE}`,
    identity.nativeID === null ? null : `nativeID=${identity.nativeID}`,
    identity.identifierDepth === null ? null : `idDepth=${identity.identifierDepth}`,
  ]);
}

function describeGeometry(geometry: ScrollViewGeometry): string {
  const { contentOffset, contentSize, bounds } = geometry;
  return joinFields([
    `offset=(${formatPoints(contentOffset.x)},${formatPoints(contentOffset.y)})`,
    `size=${formatPoints(contentSize.width)}x${formatPoints(contentSize.height)}`,
    `bounds=(${formatPoints(bounds.x)},${formatPoints(bounds.y)} ` +
      `${formatPoints(bounds.width)}x${formatPoints(bounds.height)})`,
    `inset=${describeInsets(geometry.contentInset)}`,
    `adjusted=${describeInsets(geometry.adjustedContentInset)}`,
    `adjust=${geometry.contentInsetAdjustmentBehavior}`,
  ]);
}

function describeInsets(insets: EdgeInsets): string {
  return (
    `t${formatPoints(insets.top)},l${formatPoints(insets.left)},` +
    `b${formatPoints(insets.bottom)},r${formatPoints(insets.right)}`
  );
}

function formatPoints(points: number): string {
  return String(Number(points.toFixed(1)));
}
