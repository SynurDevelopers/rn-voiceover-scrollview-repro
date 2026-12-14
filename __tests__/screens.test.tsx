import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { GroceryProvider } from '../src/state/GroceryContext';
import GroceriesScreen from '../app/(tabs)/(groceries)/index';
import GroceryItemDetailScreen from '../app/(tabs)/(groceries)/item/[id]';
import SettingsScreen from '../app/(tabs)/(settings)/index';
import ReproGuideScreen from '../app/(tabs)/(settings)/repro-guide';

const mockPush = jest.fn();
const mockBack = jest.fn();
let mockParams: Record<string, string> = { id: 'avocados' };

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockPush,
    back: mockBack,
  }),
  useLocalSearchParams: () => mockParams,
}));

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

function renderWithProvider(ui: React.ReactElement) {
  return render(<GroceryProvider>{ui}</GroceryProvider>);
}

describe('PantryList screens', () => {
  beforeEach(() => {
    mockPush.mockClear();
    mockBack.mockClear();
    mockParams = { id: 'avocados' };
  });

  it('renders GroceriesScreen in a ScrollView, supports Short/Full modes, adding, and pushing detail', async () => {
    const { getByTestId, queryByText, getByText } = await renderWithProvider(
      <GroceriesScreen />
    );

    expect(getByTestId('groceries-scroll-view')).toBeTruthy();
    expect(getByText('Hass Avocados')).toBeTruthy();
    expect(getByText('Baby Spinach')).toBeTruthy();

    // Switch to Short List (4 items) for single-page "Page 1 of 1" repro
    await fireEvent.press(getByTestId('mode-short-list'));
    expect(getByText('Hass Avocados')).toBeTruthy();
    expect(queryByText('Baby Spinach')).toBeNull();

    // Add a new item
    await fireEvent.changeText(getByTestId('add-item-input'), 'Fresh Basil');
    await fireEvent.press(getByTestId('add-item-button'));
    expect(getByText('Fresh Basil')).toBeTruthy();

    // Open pushed detail screen on Groceries stack
    await fireEvent.press(getByTestId('item-row-avocados'));
    expect(mockPush).toHaveBeenCalledWith('/(tabs)/(groceries)/item/avocados');
  });

  it('renders GroceryItemDetailScreen in a ScrollView and supports toggling and popping back', async () => {
    const { getByTestId, getByText } = await renderWithProvider(
      <GroceryItemDetailScreen />
    );

    expect(getByTestId('item-detail-scroll-view')).toBeTruthy();
    expect(getByText('Hass Avocados')).toBeTruthy();
    expect(getByText('Mark as Purchased')).toBeTruthy();

    await fireEvent.press(getByTestId('detail-toggle-purchased'));
    expect(getByText('Purchased')).toBeTruthy();

    await fireEvent.press(getByTestId('detail-back-button'));
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it('renders SettingsScreen in a ScrollView and pushes Repro Guide onto Settings stack', async () => {
    const { getByTestId } = await renderWithProvider(<SettingsScreen />);

    expect(getByTestId('settings-scroll-view')).toBeTruthy();
    await fireEvent(getByTestId('switch-short-list'), 'valueChange', true);
    await fireEvent.press(getByTestId('link-repro-guide'));

    expect(mockPush).toHaveBeenCalledWith('/(tabs)/(settings)/repro-guide');
  });

  it('renders ReproGuideScreen with steps and pops back to Settings', async () => {
    const { getByTestId, getByText } = await renderWithProvider(<ReproGuideScreen />);

    expect(getByTestId('repro-guide-scroll-view')).toBeTruthy();
    expect(getByText('react/react-native#60838')).toBeTruthy();

    await fireEvent.press(getByTestId('repro-guide-back'));
    expect(mockBack).toHaveBeenCalledTimes(1);
  });
});
