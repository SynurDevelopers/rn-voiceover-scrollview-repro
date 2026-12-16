import React from 'react';
import { Stack } from 'expo-router';
import { createStackTimelineListeners } from '../../../src/debug/voiceOverLog';
import { colors } from '../../../src/theme/tokens';

const GROCERIES_STACK_TIMELINE_LISTENERS = createStackTimelineListeners('groceries-stack');

export default function GroceriesStackLayout() {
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
      <Stack.Screen name="index" options={{ title: 'Groceries' }} />
      <Stack.Screen name="item/[id]" options={{ title: 'Item Details' }} />
      <Stack.Screen name="item/[id]/notes" options={{ title: 'Shopping Notes' }} />
    </Stack>
  );
}
