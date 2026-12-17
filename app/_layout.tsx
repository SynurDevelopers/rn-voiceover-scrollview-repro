import React from 'react';
import { StyleSheet } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { createStackTimelineListeners, useVoiceOverTimeline } from '../src/debug/voiceOverLog';
import { GroceryProvider } from '../src/state/GroceryContext';
import { colors } from '../src/theme/tokens';

const ROOT_STACK_TIMELINE_LISTENERS = createStackTimelineListeners('root-stack');

export default function RootLayout() {
  useVoiceOverTimeline();

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <KeyboardProvider>
          <GroceryProvider>
            <StatusBar style="dark" />
            <Stack
              screenListeners={ROOT_STACK_TIMELINE_LISTENERS}
              screenOptions={{
                headerStyle: { backgroundColor: colors.canvas },
                headerShadowVisible: false,
                headerTintColor: colors.accent,
                headerTitleStyle: { color: colors.inkPrimary, fontWeight: '600' },
                contentStyle: { backgroundColor: colors.canvas },
              }}
            >
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="index" options={{ headerShown: false }} />
              <Stack.Screen
                name="shopping-history"
                options={{ title: 'Shopping History', headerBackTitle: 'Settings' }}
              />
              <Stack.Screen name="receipt/[id]" options={{ title: 'Receipt' }} />
            </Stack>
          </GroceryProvider>
        </KeyboardProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
