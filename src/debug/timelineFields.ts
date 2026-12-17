import type { ViewPlacement } from '../../modules/voiceover-logger';

export const MISSING_VALUE = '-';

export function joinFields(fields: (string | null)[]): string {
  return fields.filter((field): field is string => field !== null).join(' ');
}

export function describeWindowState(placement: Pick<ViewPlacement, 'isInWindow' | 'isHidden'>): string {
  return `inWindow=${placement.isInWindow} hidden=${placement.isHidden}`;
}

export function describeViewController(
  placement: Pick<ViewPlacement, 'viewControllerClass' | 'isViewControllerVisible'>
): string {
  return (
    `vc=${placement.viewControllerClass ?? MISSING_VALUE} ` +
    `vcVisible=${placement.isViewControllerVisible ?? MISSING_VALUE}`
  );
}
