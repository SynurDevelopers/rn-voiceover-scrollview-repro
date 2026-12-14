import React from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import pkg from '../../../package.json';
import { colors, MIN_TOUCH_TARGET, radii, spacing } from '../../../src/theme/tokens';

const REPRO_STEPS = [
  'Enable VoiceOver in iOS Settings (optional: enable Caption Panel).',
  'Open the Groceries tab (Stack A). Use Full for multi-page or Short (4) for single-page ScrollView.',
  'Switch to the Settings tab (Stack B) so Stack A remains mounted in memory.',
  'Switch back to the Groceries tab without scrolling.',
  'Wait 1–2 seconds after VoiceOver focus lands on the screen and listen for "Page X of Y".',
] as const;

const STACK_SPEC = [
  { label: 'Issue', value: 'react/react-native#60838' },
  { label: 'Platform', value: `${Platform.OS} ${String(Platform.Version)}` },
  { label: 'React Native', value: `${pkg.dependencies['react-native']} (Fabric)` },
  {
    label: 'Expo SDK',
    value: Constants.expoConfig?.sdkVersion ?? pkg.dependencies.expo,
  },
  { label: 'expo-router', value: pkg.dependencies['expo-router'] },
  { label: 'react-native-screens', value: pkg.dependencies['react-native-screens'] },
  {
    label: 'keyboard-controller',
    value: pkg.dependencies['react-native-keyboard-controller'],
  },
  { label: 'Navigator', value: 'JS Tabs (lazy: false) + 2 Stacks' },
] as const;

export default function ReproGuideScreen() {
  const router = useRouter();

  return (
    <ScrollView
      testID="repro-guide-scroll-view"
      style={styles.scroll}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
    >
      <View style={styles.card}>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          Reproduction Steps
        </Text>
        {REPRO_STEPS.map((step, index) => (
          <View key={step} style={styles.stepRow}>
            <View style={styles.stepBadge}>
              <Text style={styles.stepNumber}>{index + 1}</Text>
            </View>
            <Text style={styles.stepText}>{step}</Text>
          </View>
        ))}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          Pinned Environment
        </Text>
        {STACK_SPEC.map((entry, index) => (
          <View
            key={entry.label}
            style={[styles.specRow, index < STACK_SPEC.length - 1 && styles.specBorder]}
          >
            <Text style={styles.specLabel}>{entry.label}</Text>
            <Text style={styles.specValue}>{entry.value}</Text>
          </View>
        ))}
      </View>

      <Pressable
        onPress={() => router.back()}
        style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel="Back to settings"
        testID="repro-guide-back"
      >
        <Ionicons name="arrow-back" size={18} color={colors.accentInk} />
        <Text style={styles.backButtonText}>Back to Settings</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.inkSecondary,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  stepBadge: {
    width: 24,
    height: 24,
    borderRadius: radii.pill,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepNumber: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.accentInk,
  },
  stepText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: colors.inkPrimary,
  },
  specRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs,
    gap: spacing.md,
  },
  specBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    paddingBottom: spacing.sm,
  },
  specLabel: {
    fontSize: 14,
    color: colors.inkSecondary,
  },
  specValue: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.inkPrimary,
  },
  backButton: {
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  backButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.accentInk,
  },
  pressed: {
    opacity: 0.72,
  },
});
