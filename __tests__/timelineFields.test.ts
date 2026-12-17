import {
  describeViewController,
  describeWindowState,
  joinFields,
} from '../src/debug/timelineFields';

describe('timeline fields', () => {
  it('joins present fields with single spaces and skips absent ones', () => {
    expect(joinFields(['focus', null, 'label="Milk"', null])).toBe('focus label="Milk"');
  });

  it('prints the window state of a view', () => {
    expect(describeWindowState({ isInWindow: false, isHidden: true })).toBe(
      'inWindow=false hidden=true'
    );
  });

  it('prints a dash for an unknown view controller and its visibility', () => {
    expect(
      describeViewController({ viewControllerClass: null, isViewControllerVisible: null })
    ).toBe('vc=- vcVisible=-');
  });
});
