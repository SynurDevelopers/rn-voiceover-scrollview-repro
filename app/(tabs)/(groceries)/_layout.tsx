import React from 'react';
import { Stack } from 'expo-router';
import { colors } from '../../../src/theme/tokens';

export default function GroceriesStackLayout() {
  return (
    <Stack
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
    </Stack>
  );
}
