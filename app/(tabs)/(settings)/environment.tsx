import React from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import Constants from 'expo-constants';
import pkg from '../../../package.json';
import { FocusGroup } from '../../../src/components/focusable';
import { JumpToTabButton } from '../../../src/components/JumpToTabButton';
import { colors, radii, spacing } from '../../../src/theme/tokens';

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
  {
    label: 'react-native-external-keyboard',
    value: pkg.dependencies['react-native-external-keyboard'],
  },
  { label: 'Navigator', value: 'JS Tabs (lazy: false) + 2 Stacks, 3 levels each' },
] as const;

export default function PinnedEnvironmentScreen() {
  return (
    <FocusGroup style={styles.screen} testID="environment-focus-group">
      <ScrollView
        testID="environment-scroll-view"
        style={styles.scroll}
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="automatic"
      >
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

        <JumpToTabButton
          tab="(groceries)"
          title="Jump to Groceries tab"
          testID="environment-jump-to-groceries"
        />
      </ScrollView>
    </FocusGroup>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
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
});
