import React from 'react';
import { Stack } from 'expo-router';
import { createStackTimelineListeners } from '../../../src/debug/voiceOverLog';
import { useGroceries } from '../../../src/state/GroceryContext';
import { colors } from '../../../src/theme/tokens';

const GROCERIES_STACK_TIMELINE_LISTENERS = createStackTimelineListeners('groceries-stack');

export default function GroceriesStackLayout() {
  const { state } = useGroceries();
  const { nonFocusableHeader } = state.settings;

  return (
    <Stack
      screenListeners={GROCERIES_STACK_TIMELINE_LISTENERS}
      screenOptions={{
        headerStyle: { backgroundColor: colors.canvas },
        headerShadowVisible: false,
        headerTintColor: colors.accent,
        headerTitleStyle: {
          color: colors.inkPrimary,
          fontWeight: '600',
        },
        contentStyle: { backgroundColor: colors.canvas },
      }}
    >
      <Stack.Screen
        name="index"
        options={{ title: 'Groceries', headerShown: !nonFocusableHeader }}
      />
      <Stack.Screen name="item/[id]" options={{ title: 'Item Details' }} />
      <Stack.Screen name="item/[id]/notes" options={{ title: 'Shopping Notes' }} />
    </Stack>
  );
}
