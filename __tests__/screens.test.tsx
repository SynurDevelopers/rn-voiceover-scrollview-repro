import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { FlashList, type FlashListProps } from '@shopify/flash-list';
import { act, fireEvent, render } from '@testing-library/react-native';
import { GroceryProvider, useGroceries } from '../src/state/GroceryContext';
import { GroceryListRow } from '../src/state/groceryReducer';
import GroceriesScreen from '../app/(tabs)/(groceries)/index';
import GroceryItemDetailScreen from '../app/(tabs)/(groceries)/item/[id]';
import GroceryItemNotesScreen from '../app/(tabs)/(groceries)/item/[id]/notes';
import SettingsScreen from '../app/(tabs)/(settings)/index';
import ReproGuideScreen from '../app/(tabs)/(settings)/repro-guide';
import PinnedEnvironmentScreen from '../app/(tabs)/(settings)/environment';

type HostNode = {
  type: string;
  props: Record<string, unknown>;
  queryAll: (predicate: (node: HostNode) => boolean) => HostNode[];
};

const ACCESSIBILITY_PROP_NAMES = [
  'accessibilityRole',
  'accessibilityLabel',
  'accessibilityState',
  'testID',
] as const;

function pickAccessibilityProps(node: { props: Record<string, unknown> }) {
  return Object.fromEntries(ACCESSIBILITY_PROP_NAMES.map((name) => [name, node.props[name]]));
}

function countHostNodes(root: HostNode, hostType: string) {
  return root.queryAll((node) => node.type === hostType).length;
}

type FiberNode = {
  type?: unknown;
  elementType?: unknown;
  memoizedProps?: unknown;
  return?: FiberNode | null;
};

function getFlashListProps(scrollNode: {
  unstable_fiber: unknown;
}): FlashListProps<GroceryListRow> {
  let cursor = scrollNode.unstable_fiber as FiberNode | null;
  while (cursor) {
    if (cursor.type === FlashList || cursor.elementType === FlashList) {
      return cursor.memoizedProps as FlashListProps<GroceryListRow>;
    }
    cursor = cursor.return ?? null;
  }
  throw new Error('Mounted FlashList fiber not found');
}

const mockPush = jest.fn();
const mockBack = jest.fn();
const mockNavigate = jest.fn();
const mockScreenOptions = jest.fn();
let mockParams: Record<string, string> = { id: 'avocados' };

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockPush,
    back: mockBack,
  }),
  useLocalSearchParams: () => mockParams,
  useNavigation: () => ({ navigate: mockNavigate }),
  useFocusEffect: () => {},
  Stack: {
    Screen: ({ options }: { options: unknown }) => {
      mockScreenOptions(options);
      return null;
    },
  },
}));

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

async function flushAnimationFrame() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

async function renderWithProvider(ui: React.ReactElement) {
  const result = await render(<GroceryProvider>{ui}</GroceryProvider>);
  await flushAnimationFrame();
  return result;
}

function HideCheckedTrigger() {
  const { setShowChecked } = useGroceries();
  return <Pressable testID="test-hide-checked" onPress={() => setShowChecked(false)} />;
}

describe('PantryList screens', () => {
  beforeEach(() => {
    mockPush.mockClear();
    mockBack.mockClear();
    mockNavigate.mockClear();
    mockScreenOptions.mockClear();
    mockParams = { id: 'avocados' };
  });

  it('defaults to FlashList with an accessible 44pt engine radiogroup and a single ScrollView', async () => {
    const { container, getByTestId, queryByTestId, getByLabelText } = await renderWithProvider(
      <GroceriesScreen />
    );

    expect(getByTestId('groceries-flash-list')).toBeTruthy();
    expect(queryByTestId('groceries-scroll-view')).toBeNull();
    expect(container.queryAll((node) => node.type === 'RCTScrollView')).toHaveLength(1);

    const engineGroup = getByLabelText('List scroll engine');
    expect(engineGroup.props.accessibilityRole).toBe('radiogroup');

    const flashOption = getByTestId('engine-flashlist');
    const scrollOption = getByTestId('engine-scrollview');
    expect(flashOption.props.accessibilityRole).toBe('radio');
    expect(flashOption.props.accessibilityState).toEqual({ checked: true });
    expect(StyleSheet.flatten(flashOption.props.style).minHeight).toBeGreaterThanOrEqual(44);

    expect(scrollOption.props.accessibilityRole).toBe('radio');
    expect(scrollOption.props.accessibilityState).toEqual({ checked: false });
    expect(StyleSheet.flatten(scrollOption.props.style).minHeight).toBeGreaterThanOrEqual(44);
  });

  it('switches between FlashList and ScrollView with mutual exclusion and matched scroll props', async () => {
    const { container, getByTestId, queryByTestId } = await renderWithProvider(<GroceriesScreen />);

    const flashScroll = getByTestId('groceries-flash-list');
    const flashContentStyle = StyleSheet.flatten(flashScroll.props.contentContainerStyle);
    expect(flashScroll.props.contentInsetAdjustmentBehavior).toBe('automatic');
    expect(flashScroll.props.keyboardShouldPersistTaps).toBe('handled');

    await fireEvent.press(getByTestId('engine-scrollview'));

    expect(queryByTestId('groceries-flash-list')).toBeNull();
    const plainScroll = getByTestId('groceries-scroll-view');
    expect(container.queryAll((node) => node.type === 'RCTScrollView')).toHaveLength(1);
    expect(getByTestId('engine-scrollview').props.accessibilityState).toEqual({ checked: true });
    expect(getByTestId('engine-flashlist').props.accessibilityState).toEqual({ checked: false });

    expect(plainScroll.props.contentInsetAdjustmentBehavior).toBe(
      flashScroll.props.contentInsetAdjustmentBehavior
    );
    expect(plainScroll.props.keyboardShouldPersistTaps).toBe(
      flashScroll.props.keyboardShouldPersistTaps
    );
    expect(StyleSheet.flatten(plainScroll.props.contentContainerStyle)).toEqual(flashContentStyle);

    await fireEvent.press(getByTestId('engine-flashlist'));
    await flushAnimationFrame();
    expect(getByTestId('groceries-flash-list')).toBeTruthy();
    expect(queryByTestId('groceries-scroll-view')).toBeNull();
    expect(container.queryAll((node) => node.type === 'RCTScrollView')).toHaveLength(1);
  });

  it('virtualizes flattened rows in FlashList and supports Full/Short, category filters, adding, and detail push', async () => {
    const { getByTestId, queryByTestId, queryByRole, queryByText, getByText, getAllByText } =
      await renderWithProvider(<GroceriesScreen />);

    const flashProps = getFlashListProps(getByTestId('groceries-flash-list'));
    const fullData = flashProps.data as GroceryListRow[];
    expect(fullData).toHaveLength(22);
    expect(flashProps.maintainVisibleContentPosition).toBeUndefined();
    expect(flashProps.getItemType?.(fullData[0], 0)).toBe('section-header');
    expect(flashProps.getItemType?.(fullData[1], 1)).toBe('item');
    expect(flashProps.keyExtractor?.(fullData[0], 0)).toBe('section:Produce');
    expect(flashProps.keyExtractor?.(fullData[1], 1)).toBe('item:avocados');

    expect(queryByTestId('groceries-nonfocusable-header')).toBeNull();
    expect(
      getByTestId('groceries-nonfocusable-header', { includeHiddenElements: true }).props
        .accessibilityElementsHidden
    ).toBe(true);
    expect(queryByRole('header', { name: 'Produce' })).toBeNull();
    expect(getAllByText('Produce', { includeHiddenElements: true }).length).toBeGreaterThan(0);
    expect(getByText('Hass Avocados')).toBeTruthy();
    expect(getByText('Baby Spinach')).toBeTruthy();

    // Switch to Short List (4 items)
    await fireEvent.press(getByTestId('mode-short-list'));
    expect(getFlashListProps(getByTestId('groceries-flash-list')).data).toHaveLength(4);
    expect(getByText('Hass Avocados')).toBeTruthy();
    expect(queryByText('Baby Spinach')).toBeNull();

    // Switch back to Full and filter by Bakery
    await fireEvent.press(getByTestId('mode-full-list'));
    await fireEvent.press(getByTestId('filter-Bakery'));
    expect(getByText('Country Sourdough Loaf')).toBeTruthy();
    expect(queryByText('Hass Avocados')).toBeNull();

    // Quick add in Bakery category
    await fireEvent.changeText(getByTestId('add-item-input'), 'Fresh Brioche');
    await fireEvent.press(getByTestId('add-item-button'));
    expect(getByText('Fresh Brioche')).toBeTruthy();

    // Reset filter to All and open detail
    await fireEvent.press(getByTestId('filter-All'));
    await fireEvent.press(getByTestId('item-row-avocados'));
    expect(mockPush).toHaveBeenCalledWith('/(tabs)/(groceries)/item/avocados');
  });

  it('supports Full/Short, category filters, adding, and detail push in ScrollView mode', async () => {
    const { getByTestId, queryByRole, queryByText, getByText, getAllByText } =
      await renderWithProvider(<GroceriesScreen />);

    await fireEvent.press(getByTestId('engine-scrollview'));
    expect(getByTestId('groceries-scroll-view')).toBeTruthy();
    expect(queryByRole('header', { name: 'Produce' })).toBeNull();
    expect(getAllByText('Produce', { includeHiddenElements: true }).length).toBeGreaterThan(0);
    expect(getByText('Hass Avocados')).toBeTruthy();
    expect(getByText('Baby Spinach')).toBeTruthy();

    await fireEvent.press(getByTestId('mode-short-list'));
    expect(getByText('Hass Avocados')).toBeTruthy();
    expect(queryByText('Baby Spinach')).toBeNull();

    await fireEvent.press(getByTestId('mode-full-list'));
    await fireEvent.press(getByTestId('filter-Bakery'));
    expect(getByText('Country Sourdough Loaf')).toBeTruthy();
    expect(queryByText('Hass Avocados')).toBeNull();

    await fireEvent.changeText(getByTestId('add-item-input'), 'Fresh Basil');
    await fireEvent.press(getByTestId('add-item-button'));
    expect(getByText('Fresh Basil')).toBeTruthy();

    await fireEvent.press(getByTestId('filter-All'));
    await fireEvent.press(getByTestId('item-row-avocados'));
    expect(mockPush).toHaveBeenCalledWith('/(tabs)/(groceries)/item/avocados');
  });

  it('renders the shared empty state in both FlashList and ScrollView when all visible items are hidden', async () => {
    const { getByTestId, getByText } = await renderWithProvider(
      <>
        <HideCheckedTrigger />
        <GroceriesScreen />
      </>
    );

    // Filter to Bakery (2 items), mark both checked, and hide checked items
    await fireEvent.press(getByTestId('filter-Bakery'));
    await fireEvent.press(getByTestId('checkbox-sourdough-loaf'));
    await fireEvent.press(getByTestId('checkbox-seeded-bagels'));
    await fireEvent.press(getByTestId('test-hide-checked'));

    expect(getByTestId('groceries-flash-list')).toBeTruthy();
    expect(getByText('Nothing left in this view')).toBeTruthy();

    await fireEvent.press(getByTestId('engine-scrollview'));
    expect(getByTestId('groceries-scroll-view')).toBeTruthy();
    expect(getByText('Nothing left in this view')).toBeTruthy();
  });

  it('keeps TextInput mounted while typing in FlashList and preserves unsaved draft across engine switches', async () => {
    const { getByTestId } = await renderWithProvider(<GroceriesScreen />);

    const inputBefore = getByTestId('add-item-input');
    await fireEvent.changeText(inputBefore, 'O');
    expect(getByTestId('add-item-input')).toBe(inputBefore);

    await fireEvent.changeText(getByTestId('add-item-input'), 'Oa');
    expect(getByTestId('add-item-input')).toBe(inputBefore);

    await fireEvent.changeText(getByTestId('add-item-input'), 'Oats');
    expect(getByTestId('add-item-input')).toBe(inputBefore);
    expect(getByTestId('add-item-input').props.value).toBe('Oats');

    await fireEvent.press(getByTestId('engine-scrollview'));
    expect(getByTestId('add-item-input').props.value).toBe('Oats');

    await fireEvent.press(getByTestId('engine-flashlist'));
    await flushAnimationFrame();
    expect(getByTestId('add-item-input').props.value).toBe('Oats');
  });

  it('renders GroceryItemDetailScreen in a ScrollView and supports toggling and popping back', async () => {
    const { getByTestId, getByText } = await renderWithProvider(<GroceryItemDetailScreen />);

    expect(getByTestId('item-detail-scroll-view')).toBeTruthy();
    expect(getByText('Hass Avocados')).toBeTruthy();
    expect(getByText('Mark as Purchased')).toBeTruthy();

    await fireEvent.press(getByTestId('detail-toggle-purchased'));
    expect(getByText('Purchased')).toBeTruthy();

    await fireEvent.press(getByTestId('detail-back-button'));
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it('titles GroceryItemDetailScreen with the item name and pushes the Shopping Notes level', async () => {
    const { getByTestId } = await renderWithProvider(<GroceryItemDetailScreen />);

    expect(mockScreenOptions).toHaveBeenCalledWith({ title: 'Hass Avocados' });
    expect(getByTestId('detail-open-notes').props.accessibilityValue).toEqual({
      text: expect.stringContaining('Pick two ripe'),
    });

    await fireEvent.press(getByTestId('detail-open-notes'));
    expect(mockPush).toHaveBeenCalledWith('/(tabs)/(groceries)/item/avocados/notes');
  });

  it('saves Shopping Notes edits through the grocery reducer and jumps to the Settings tab', async () => {
    const { getByTestId, getAllByRole } = await renderWithProvider(
      <>
        <GroceryItemNotesScreen />
        <GroceryItemDetailScreen />
      </>
    );

    expect(getByTestId('item-notes-scroll-view')).toBeTruthy();
    expect(getAllByRole('header', { name: 'Hass Avocados' })).toHaveLength(2);

    await fireEvent.changeText(getByTestId('notes-input'), 'Ripe by Friday');
    expect(getByTestId('notes-input').props.value).toBe('Ripe by Friday');
    expect(getByTestId('detail-open-notes').props.accessibilityValue).toEqual({
      text: 'Ripe by Friday',
    });

    await fireEvent.press(getByTestId('notes-jump-to-settings'));
    expect(mockNavigate).toHaveBeenCalledWith('(settings)');
  });

  it('renders a not-found message on Shopping Notes for an unknown item', async () => {
    mockParams = { id: 'missing-item' };
    const { getByText, queryByTestId } = await renderWithProvider(<GroceryItemNotesScreen />);

    expect(getByText('Item not found')).toBeTruthy();
    expect(queryByTestId('notes-input')).toBeNull();
  });

  it('renders SettingsScreen with engine-neutral Short List subtitle and pushes Repro Guide', async () => {
    const { getByTestId, getByText } = await renderWithProvider(<SettingsScreen />);

    expect(getByTestId('settings-scroll-view')).toBeTruthy();
    expect(getByTestId('switch-short-list').props.accessibilityHint).toBe(
      'Show 4 items so the list fits one screen (Page 1 of 1)'
    );
    expect(
      getByText('Show 4 items so the list fits one screen (Page 1 of 1)', {
        includeHiddenElements: true,
      })
    ).toBeTruthy();
    await fireEvent(getByTestId('switch-short-list'), 'valueChange', true);
    await fireEvent.press(getByTestId('link-repro-guide'));

    expect(mockPush).toHaveBeenCalledWith('/(tabs)/(settings)/repro-guide');
  });

  it('switches every focusable control between library wrappers and plain components from Settings', async () => {
    const { container, getByTestId, getByText } = await renderWithProvider(
      <>
        <SettingsScreen />
        <GroceriesScreen />
      </>
    );
    const root = container as unknown as HostNode;
    const wrappersSwitch = getByTestId('switch-keyboard-focus-wrappers');
    const engineOptionPropsWithWrappers = pickAccessibilityProps(getByTestId('engine-flashlist'));

    expect(wrappersSwitch.props.value).toBe(true);
    expect(wrappersSwitch.props.accessibilityLabel).toBe('Keyboard Focus Wrappers');
    expect(getByText('Keyboard focus wrappers: On')).toBeTruthy();
    expect(countHostNodes(root, 'ExternalKeyboardView')).toBeGreaterThan(20);
    expect(countHostNodes(root, 'TextInputFocusWrapper')).toBe(1);
    expect(countHostNodes(root, 'KeyboardFocusGroup')).toBe(2);

    await fireEvent(wrappersSwitch, 'valueChange', false);
    await flushAnimationFrame();

    expect(getByTestId('switch-keyboard-focus-wrappers').props.value).toBe(false);
    expect(getByText('Keyboard focus wrappers: Off')).toBeTruthy();
    expect(countHostNodes(root, 'ExternalKeyboardView')).toBe(0);
    expect(countHostNodes(root, 'TextInputFocusWrapper')).toBe(0);
    expect(countHostNodes(root, 'KeyboardFocusGroup')).toBe(0);
    expect(pickAccessibilityProps(getByTestId('engine-flashlist'))).toEqual(
      engineOptionPropsWithWrappers
    );
    expect(StyleSheet.flatten(getByTestId('item-row-avocados').props.style).minHeight).toBe(44);
  });

  it('keeps headers non-focusable by default so the vertical FlashList comes first, and toggles back from Settings', async () => {
    const { getByRole, getByTestId, queryByRole, queryByTestId } = await renderWithProvider(
      <>
        <SettingsScreen />
        <GroceriesScreen />
      </>
    );

    const headerSwitch = getByTestId('switch-non-focusable-header');
    expect(headerSwitch.props.value).toBe(true);
    expect(queryByTestId('groceries-nonfocusable-header')).toBeNull();
    expect(queryByTestId('settings-nonfocusable-header')).toBeNull();
    expect(
      getByTestId('groceries-nonfocusable-header', { includeHiddenElements: true }).props
        .accessibilityElementsHidden
    ).toBe(true);
    expect(
      getByTestId('settings-nonfocusable-header', { includeHiddenElements: true }).props
        .accessibilityElementsHidden
    ).toBe(true);
    expect(queryByRole('header', { name: 'Produce' })).toBeNull();

    await fireEvent.press(getByTestId('groceries-open-shopping-history'));
    expect(mockPush).toHaveBeenCalledWith('/shopping-history');

    await fireEvent(headerSwitch, 'valueChange', false);
    await flushAnimationFrame();

    expect(getByTestId('switch-non-focusable-header').props.value).toBe(false);
    expect(
      queryByTestId('groceries-nonfocusable-header', { includeHiddenElements: true })
    ).toBeNull();
    expect(
      queryByTestId('settings-nonfocusable-header', { includeHiddenElements: true })
    ).toBeNull();
    expect(getByRole('header', { name: 'Produce' })).toBeTruthy();

    const focusRestoreSwitch = getByTestId('switch-focus-restore');
    expect(focusRestoreSwitch.props.value).toBe(true);
    await fireEvent(focusRestoreSwitch, 'valueChange', false);
    expect(getByTestId('switch-focus-restore').props.value).toBe(false);
  });

  it('renders ReproGuideScreen with deep paths, the 2x2x2 matrix, interpretation, and unverified status', async () => {
    const { getByTestId, getByText, getAllByText } = await renderWithProvider(<ReproGuideScreen />);

    expect(getByTestId('repro-guide-scroll-view')).toBeTruthy();
    expect(getByText('Deep Navigation Paths')).toBeTruthy();
    expect(getByText(/Groceries -> item -> Shopping Notes/)).toBeTruthy();
    expect(getByText(/inWindow=false/)).toBeTruthy();
    expect(getByText('Isolation Matrix: engine × length × wrappers')).toBeTruthy();
    expect(getByText(/stale focus only with wrappers on/i)).toBeTruthy();
    expect(getByText(/FlashList \+ Full/i)).toBeTruthy();
    expect(getByText(/FlashList \+ Short/i)).toBeTruthy();
    expect(getByText(/ScrollView \+ Full/i)).toBeTruthy();
    expect(getByText(/ScrollView \+ Short/i)).toBeTruthy();
    expect(getAllByText(/maintainVisibleContentPosition/i).length).toBeGreaterThanOrEqual(1);
    expect(getByText(/~0\.75s iOS 27\.2 deferred/i)).toBeTruthy();

    await fireEvent.press(getByTestId('link-environment'));
    expect(mockPush).toHaveBeenCalledWith('/(tabs)/(settings)/environment');

    await fireEvent.press(getByTestId('repro-guide-back'));
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it('renders PinnedEnvironmentScreen with the pinned versions and jumps to the Groceries tab', async () => {
    const { getByTestId, getByText } = await renderWithProvider(<PinnedEnvironmentScreen />);

    expect(getByTestId('environment-scroll-view')).toBeTruthy();
    expect(getByText('react/react-native#60838')).toBeTruthy();
    expect(getByText('@shopify/flash-list')).toBeTruthy();
    expect(getByText('2.0.2')).toBeTruthy();
    expect(getByText('react-native-external-keyboard')).toBeTruthy();
    expect(getByText('0.6.7')).toBeTruthy();

    await fireEvent.press(getByTestId('environment-jump-to-groceries'));
    expect(mockNavigate).toHaveBeenCalledWith('(groceries)');
  });
});
