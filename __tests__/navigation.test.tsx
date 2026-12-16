import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

jest.mock('react-native-keyboard-controller', () => ({
  KeyboardProvider: ({ children }: { children: React.ReactNode }) => children,
}));

describe('Expo Router mounted stacks topology', () => {
  it('mounts both Groceries (FlashList default) and Settings stacks and preserves state across tab switches', async () => {
    await renderRouter('./app', { initialUrl: '/(tabs)/(groceries)' });

    const groceriesFlashBefore = screen.getByTestId('groceries-flash-list');
    expect(groceriesFlashBefore).toBeTruthy();
    expect(screen.queryByTestId('groceries-scroll-view')).toBeNull();

    // Both tabs are mounted up front (lazy: false); inactive tab is hidden while mounted
    expect(
      screen.getByTestId('settings-scroll-view', { includeHiddenElements: true })
    ).toBeTruthy();

    // Type local draft state into Groceries screen to verify the screen stays mounted across stack switch
    await fireEvent.changeText(screen.getByTestId('add-item-input'), 'Pears');

    // Switch to Settings tab (Stack B) and push a sub-screen onto Stack B
    await fireEvent.press(screen.getByLabelText('Settings tab'));
    expect(screen.getByTestId('settings-scroll-view')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('link-repro-guide'));
    expect(screen.getByTestId('repro-guide-scroll-view')).toBeTruthy();

    // Groceries FlashList stayed mounted (hidden) while Settings stack was active
    expect(
      screen.getByTestId('groceries-flash-list', { includeHiddenElements: true })
    ).toBe(groceriesFlashBefore);

    // Switch back to Groceries tab (Stack A) and confirm FlashList & local draft state stayed mounted
    await fireEvent.press(screen.getByLabelText('Groceries tab'));
    expect(screen.getByTestId('groceries-flash-list')).toBe(groceriesFlashBefore);
    expect(screen.getByTestId('add-item-input').props.value).toBe('Pears');
  });

  it('preserves ScrollView container and draft state across tab switches after switching engines', async () => {
    await renderRouter('./app', { initialUrl: '/(tabs)/(groceries)' });

    await fireEvent.press(screen.getByTestId('engine-scrollview'));
    const groceriesScrollBefore = screen.getByTestId('groceries-scroll-view');
    expect(groceriesScrollBefore).toBeTruthy();
    expect(screen.queryByTestId('groceries-flash-list')).toBeNull();

    await fireEvent.changeText(screen.getByTestId('add-item-input'), 'Figs');

    await fireEvent.press(screen.getByLabelText('Settings tab'));
    expect(screen.getByTestId('settings-scroll-view')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('link-repro-guide'));
    expect(screen.getByTestId('repro-guide-scroll-view')).toBeTruthy();

    expect(
      screen.getByTestId('groceries-scroll-view', { includeHiddenElements: true })
    ).toBe(groceriesScrollBefore);

    await fireEvent.press(screen.getByLabelText('Groceries tab'));
    expect(screen.getByTestId('groceries-scroll-view')).toBe(groceriesScrollBefore);
    expect(screen.getByTestId('add-item-input').props.value).toBe('Figs');
  });

  it('keeps both stacks three levels deep while jumping between tabs from the deepest screens', async () => {
    await renderRouter('./app', { initialUrl: '/(tabs)/(groceries)' });

    await fireEvent.press(screen.getByTestId('item-row-avocados'));
    expect(screen.getByTestId('item-detail-scroll-view')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('detail-open-notes'));
    await fireEvent.changeText(screen.getByTestId('notes-input'), 'Ripe by Friday');

    await fireEvent.press(screen.getByTestId('notes-jump-to-settings'));
    expect(screen.getByTestId('settings-scroll-view')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('link-repro-guide'));
    await fireEvent.press(screen.getByTestId('link-environment'));
    const environmentBefore = screen.getByTestId('environment-scroll-view');

    await fireEvent.press(screen.getByTestId('environment-jump-to-groceries'));
    expect(screen.getByTestId('notes-input').props.value).toBe('Ripe by Friday');
    expect(
      screen.getByTestId('environment-scroll-view', { includeHiddenElements: true })
    ).toBe(environmentBefore);

    await fireEvent.press(screen.getByLabelText('Settings tab'));
    expect(screen.getByTestId('environment-scroll-view')).toBe(environmentBefore);
  });
});
