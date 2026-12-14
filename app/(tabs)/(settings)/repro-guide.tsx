import React from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import pkg from '../../../package.json';
import { colors, MIN_TOUCH_TARGET, radii, spacing } from '../../../src/theme/tokens';

const REPRO_STEPS = [
  'Enable VoiceOver in iOS Settings (optional: enable Caption Panel).',
  'Open the Groceries tab (Stack A) and pick an Engine (FlashList or ScrollView) and Length (Full for multi-page or Short for single-page).',
  'Switch to the Settings tab (Stack B) so Stack A remains mounted in memory.',
  'Switch back to the Groceries tab without scrolling.',
  'Wait 1–2 seconds after VoiceOver focus lands on the screen and listen for "Page X of Y". Repeat across the 2x2 matrix below.',
] as const;

const MATRIX_ROWS = [
  {
    cell: 'FlashList + Full (18)',
    description: 'Default mode: virtualized multi-page list mirroring the real-world setup.',
  },
  {
    cell: 'FlashList + Short (4)',
    description: 'Single-page non-scrollable FlashList (tests "Page 1 of 1").',
  },
  {
    cell: 'ScrollView + Full (18)',
    description: 'Plain React Native multi-page ScrollView with matching scroll props.',
  },
  {
    cell: 'ScrollView + Short (4)',
    description: 'Plain React Native single-page ScrollView control baseline.',
  },
] as const;

const INTERPRETATION_NOTES = [
  'Both FlashList & ScrollView reproduce -> points to React Native ScrollView / Fabric, react-native-screens, Expo Router, or iOS 27 UIKit.',
  'FlashList only reproduces -> isolates a FlashList v2 trigger (for example, default maintainVisibleContentPosition or <ScrollAnchor>).',
  'Full only reproduces -> ties the trigger to scrollable multi-page content rather than single-page containers.',
  'Neither reproduces -> points to something outside this minimal two-stack topology.',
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
  { label: '@shopify/flash-list', value: pkg.dependencies['@shopify/flash-list'] },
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
          2x2 Isolation Matrix
        </Text>
        {MATRIX_ROWS.map((row, index) => (
          <View
            key={row.cell}
            style={[styles.matrixRow, index < MATRIX_ROWS.length - 1 && styles.specBorder]}
          >
            <Text style={styles.matrixCell}>{row.cell}</Text>
            <Text style={styles.matrixDescription}>{row.description}</Text>
          </View>
        ))}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          Interpreting Outcomes & Known Differences
        </Text>
        {INTERPRETATION_NOTES.map((note) => (
          <Text key={note} style={styles.noteText}>
            • {note}
          </Text>
        ))}
        <Text style={styles.noteText}>
          Known default difference: FlashList v2 enables maintainVisibleContentPosition
          (minIndexForVisible: 0) with an invisible ScrollAnchor inside its ScrollView by default.
          This demo leaves those defaults untouched to faithfully match real-world usage.
        </Text>
        <Text style={styles.statusNote}>
          Physical iOS 27 VoiceOver reproduction in this demo build is currently unverified and
          awaiting device testing.
        </Text>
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
  matrixRow: {
    gap: spacing.xs,
    paddingVertical: spacing.xs,
  },
  matrixCell: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.inkPrimary,
  },
  matrixDescription: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.inkSecondary,
  },
  noteText: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.inkPrimary,
  },
  statusNote: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '600',
    color: colors.inkSecondary,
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
