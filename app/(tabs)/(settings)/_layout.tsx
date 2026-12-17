import React from 'react';
import { Stack } from 'expo-router';
import { createStackTimelineListeners } from '../../../src/debug/voiceOverLog';
import { useGroceries } from '../../../src/state/GroceryContext';
import { colors } from '../../../src/theme/tokens';

const SETTINGS_STACK_TIMELINE_LISTENERS = createStackTimelineListeners('settings-stack');

export default function SettingsStackLayout() {
  const { state } = useGroceries();
  const { nonFocusableHeader } = state.settings;

  return (
    <Stack
      screenListeners={SETTINGS_STACK_TIMELINE_LISTENERS}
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
        options={{ title: 'Settings', headerShown: !nonFocusableHeader }}
      />
      <Stack.Screen name="repro-guide" options={{ title: 'VoiceOver Repro Guide' }} />
      <Stack.Screen name="environment" options={{ title: 'Pinned Environment' }} />
    </Stack>
  );
}
