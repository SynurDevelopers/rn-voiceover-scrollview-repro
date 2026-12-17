import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { createTabTimelineListeners } from '../../src/debug/voiceOverLog';
import { colors } from '../../src/theme/tokens';

const TAB_TIMELINE_LISTENERS = createTabTimelineListeners();

export default function TabsLayout() {
  return (
    <Tabs
      detachInactiveScreens={false}
      screenListeners={TAB_TIMELINE_LISTENERS}
      screenOptions={{
        headerShown: false,
        // Keep both navigation stacks mounted and attached in-window to match #60838 repro conditions.
        lazy: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.inkMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="(groceries)"
        options={{
          title: 'Groceries',
          tabBarAccessibilityLabel: 'Groceries tab',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons
              name={focused ? 'basket' : 'basket-outline'}
              size={size}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="(settings)"
        options={{
          title: 'Settings',
          tabBarAccessibilityLabel: 'Settings tab',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons
              name={focused ? 'settings' : 'settings-outline'}
              size={size}
              color={color}
            />
          ),
        }}
      />
    </Tabs>
  );
}
