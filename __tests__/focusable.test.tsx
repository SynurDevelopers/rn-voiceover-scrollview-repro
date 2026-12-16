import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
import {
  FocusablePressable,
  FocusableTextInput,
  FocusGroup,
  KeyboardFocusWrappersProvider,
} from '../src/components/focusable';

type HostNode = {
  type: string;
  props: Record<string, unknown>;
  queryAll: (predicate: (node: HostNode) => boolean) => HostNode[];
};

const LIBRARY_PRESSABLE_HOST = 'ExternalKeyboardView';
const LIBRARY_TEXT_INPUT_HOST = 'TextInputFocusWrapper';
const LIBRARY_FOCUS_GROUP_HOST = 'KeyboardFocusGroup';

const fixtureStyles = StyleSheet.create({
  fill: { flex: 1 },
  touchTarget: { minHeight: 44 },
  pressed: { opacity: 0.5 },
});

const ACCESSIBILITY_PROP_NAMES = [
  'accessible',
  'accessibilityRole',
  'accessibilityLabel',
  'accessibilityHint',
  'accessibilityState',
  'accessibilityValue',
  'testID',
] as const;

function pickAccessibilityProps(node: HostNode) {
  return Object.fromEntries(ACCESSIBILITY_PROP_NAMES.map((name) => [name, node.props[name]]));
}

function countHostNodes(root: HostNode, hostType: string) {
  return root.queryAll((node) => node.type === hostType).length;
}

async function renderInMode(isEnabled: boolean, ui: React.ReactElement) {
  const result = await render(
    <KeyboardFocusWrappersProvider isEnabled={isEnabled}>{ui}</KeyboardFocusWrappersProvider>
  );
  return { ...result, root: result.container as unknown as HostNode };
}

describe('FocusablePressable', () => {
  const onPress = jest.fn();
  const pressable = (
    <FocusablePressable
      onPress={onPress}
      style={({ pressed }) => [fixtureStyles.touchTarget, pressed && fixtureStyles.pressed]}
      containerStyle={fixtureStyles.fill}
      accessibilityRole="radio"
      accessibilityState={{ checked: true }}
      accessibilityLabel="FlashList engine"
      accessibilityHint="Switches the list engine"
      testID="engine-flashlist"
    >
      <Text>FlashList</Text>
    </FocusablePressable>
  );

  beforeEach(() => onPress.mockClear());

  it('wraps the Pressable in the library native view only when wrappers are on', async () => {
    const wrapped = await renderInMode(true, pressable);
    expect(countHostNodes(wrapped.root, LIBRARY_PRESSABLE_HOST)).toBe(1);
    const [libraryView] = wrapped.root.queryAll((node) => node.type === LIBRARY_PRESSABLE_HOST);
    expect(countHostNodes(libraryView, 'View')).toBeGreaterThan(0);
    expect(StyleSheet.flatten(libraryView.props.style as never)).toEqual({ flex: 1 });

    const plain = await renderInMode(false, pressable);
    expect(countHostNodes(plain.root, LIBRARY_PRESSABLE_HOST)).toBe(0);
  });

  it('renders identical accessibility props and touch target in both modes', async () => {
    const wrapped = await renderInMode(true, pressable);
    const wrappedHost = wrapped.getByTestId('engine-flashlist') as unknown as HostNode;
    const plain = await renderInMode(false, pressable);
    const plainHost = plain.getByTestId('engine-flashlist') as unknown as HostNode;

    expect(pickAccessibilityProps(wrappedHost)).toEqual(pickAccessibilityProps(plainHost));
    expect(pickAccessibilityProps(plainHost)).toMatchObject({
      accessibilityRole: 'radio',
      accessibilityState: { checked: true },
      accessibilityLabel: 'FlashList engine',
      accessibilityHint: 'Switches the list engine',
    });
    expect(StyleSheet.flatten(wrappedHost.props.style as never)).toEqual(
      StyleSheet.flatten(plainHost.props.style as never)
    );
  });

  it.each([true, false])('calls onPress when pressed with wrappers %s', async (isEnabled) => {
    const { getByTestId } = await renderInMode(isEnabled, pressable);
    await fireEvent.press(getByTestId('engine-flashlist'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('uses the wrappers by default when no provider is mounted', async () => {
    const result = await render(pressable);
    expect(countHostNodes(result.container as unknown as HostNode, LIBRARY_PRESSABLE_HOST)).toBe(1);
  });
});

describe('FocusableTextInput', () => {
  const onChangeText = jest.fn();
  const input = (
    <FocusableTextInput
      value="Oats"
      onChangeText={onChangeText}
      containerStyle={fixtureStyles.fill}
      style={fixtureStyles.touchTarget}
      accessibilityLabel="Add grocery item"
      testID="add-item-input"
    />
  );

  it('wraps the TextInput in the library native wrapper only when wrappers are on', async () => {
    const wrapped = await renderInMode(true, input);
    expect(countHostNodes(wrapped.root, LIBRARY_TEXT_INPUT_HOST)).toBe(1);

    const plain = await renderInMode(false, input);
    expect(countHostNodes(plain.root, LIBRARY_TEXT_INPUT_HOST)).toBe(0);
  });

  it('renders identical accessibility props, value and editability in both modes', async () => {
    const wrapped = await renderInMode(true, input);
    const wrappedHost = wrapped.getByTestId('add-item-input') as unknown as HostNode;
    const plain = await renderInMode(false, input);
    const plainHost = plain.getByTestId('add-item-input') as unknown as HostNode;

    expect(pickAccessibilityProps(wrappedHost)).toEqual(pickAccessibilityProps(plainHost));
    expect(wrappedHost.props.value).toBe(plainHost.props.value);
    expect(wrappedHost.props.editable ?? true).toBe(plainHost.props.editable ?? true);
  });

  it.each([true, false])('reports typed text with wrappers %s', async (isEnabled) => {
    onChangeText.mockClear();
    const { getByTestId } = await renderInMode(isEnabled, input);
    await fireEvent.changeText(getByTestId('add-item-input'), 'Pears');
    expect(onChangeText).toHaveBeenCalledWith('Pears');
  });
});

describe('FocusGroup', () => {
  const group = (
    <FocusGroup style={fixtureStyles.fill} testID="settings-focus-group">
      <Text>Content</Text>
    </FocusGroup>
  );

  it('renders the library focus group when wrappers are on and a plain View when off', async () => {
    const wrapped = await renderInMode(true, group);
    expect(wrapped.getByTestId('settings-focus-group').type).toBe(LIBRARY_FOCUS_GROUP_HOST);

    const plain = await renderInMode(false, group);
    expect(plain.getByTestId('settings-focus-group').type).toBe('View');
    expect(countHostNodes(plain.root, LIBRARY_FOCUS_GROUP_HOST)).toBe(0);
  });
});
