import React from 'react';
import { Stack } from 'expo-router';
import { createStackTimelineListeners } from '../../../src/debug/voiceOverLog';
import { colors } from '../../../src/theme/tokens';

const SETTINGS_STACK_TIMELINE_LISTENERS = createStackTimelineListeners('settings-stack');

export default function SettingsStackLayout() {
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
      <Stack.Screen name="index" options={{ title: 'Settings' }} />
      <Stack.Screen name="repro-guide" options={{ title: 'VoiceOver Repro Guide' }} />
      <Stack.Screen name="environment" options={{ title: 'Pinned Environment' }} />
    </Stack>
  );
}
