import React, { useContext } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { FocusGroup } from '../../../src/components/focusable';
import { SettingRow } from '../../../src/components/SettingRow';
import { useGroceries } from '../../../src/state/GroceryContext';
import { colors, radii, spacing } from '../../../src/theme/tokens';

export default function SettingsScreen() {
  const router = useRouter();
  const insets = useContext(SafeAreaInsetsContext);
  const {
    state,
    counts,
    setShowChecked,
    setGroupByAisle,
    setShortListMode,
    setKeyboardFocusWrappers,
    setNonFocusableHeader,
    resetDemoData,
  } = useGroceries();
  const { nonFocusableHeader } = state.settings;
  const topInset = nonFocusableHeader ? (insets?.top ?? 0) : 0;

  const handleReset = () => {
    Alert.alert(
      'Reset Demo Data',
      'Restore the 18 sample grocery items and default list preferences?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Reset', style: 'destructive', onPress: resetDemoData },
      ]
    );
  };

  return (
    <FocusGroup style={styles.screen} testID="settings-focus-group">
      {nonFocusableHeader ? (
        <View
          style={[styles.nonFocusableHeader, { paddingTop: topInset + spacing.sm }]}
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          testID="settings-nonfocusable-header"
        >
          <Text style={styles.nonFocusableTitle}>Settings</Text>
        </View>
      ) : null}
      <ScrollView
        testID="settings-scroll-view"
        style={styles.scroll}
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="automatic"
      >
        <View style={styles.section}>
          <Text style={styles.sectionTitle} accessibilityRole="header">
            List Preferences
          </Text>
          <View style={styles.card}>
            <SettingRow
              kind="switch"
              icon="checkmark-done-outline"
              title="Show Checked Items"
              subtitle="Keep purchased groceries visible in the list"
              value={state.settings.showCheckedItems}
              onValueChange={setShowChecked}
              testID="switch-show-checked"
            />
            <SettingRow
              kind="switch"
              icon="albums-outline"
              title="Group by Aisle"
              subtitle="Organize groceries into Produce, Dairy, Bakery, and Pantry"
              value={state.settings.groupByAisle}
              onValueChange={setGroupByAisle}
              testID="switch-group-aisle"
            />
            <SettingRow
              kind="switch"
              icon="resize-outline"
              title="Short List Mode (Single Page)"
              subtitle="Show 4 items so the list fits one screen (Page 1 of 1)"
              value={state.settings.shortListMode}
              onValueChange={setShortListMode}
              testID="switch-short-list"
            />
            <SettingRow
              kind="switch"
              icon="keypad-outline"
              title="Keyboard Focus Wrappers"
              subtitle="Wrap controls in react-native-external-keyboard focus views"
              value={state.settings.keyboardFocusWrappers}
              onValueChange={setKeyboardFocusWrappers}
              testID="switch-keyboard-focus-wrappers"
            />
            <SettingRow
              kind="switch"
              icon="eye-off-outline"
              title="Non-Focusable Header (List First)"
              subtitle="Hide nav header so VoiceOver lands directly inside the list"
              value={state.settings.nonFocusableHeader}
              onValueChange={setNonFocusableHeader}
              isLast
              testID="switch-non-focusable-header"
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle} accessibilityRole="header">
            Purchases
          </Text>
          <View style={styles.card}>
            <SettingRow
              kind="link"
              icon="receipt-outline"
              title="Shopping History"
              subtitle="Browse sample receipts in full screen"
              onPress={() => router.push('/shopping-history')}
              isLast
              testID="link-shopping-history"
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle} accessibilityRole="header">
            Diagnostics & Data
          </Text>
          <View style={styles.card}>
            <SettingRow
              kind="link"
              icon="accessibility-outline"
              title="VoiceOver Repro Guide"
              subtitle="Step-by-step protocol for react/react-native#60838"
              valueLabel="Issue #60838"
              onPress={() => router.push('/(tabs)/(settings)/repro-guide')}
              testID="link-repro-guide"
            />
            <SettingRow
              kind="link"
              icon="refresh-outline"
              title="Reset Demo Groceries"
              subtitle={`Currently ${counts.total} items in active view`}
              onPress={handleReset}
              destructive
              isLast
              testID="button-reset-demo"
            />
          </View>
        </View>

        <Text style={styles.footer}>
          Expo SDK 57 · React Native 0.86.3 · Fabric{'\n'}
          Two tab stacks and a full-screen history
        </Text>
      </ScrollView>
    </FocusGroup>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  nonFocusableHeader: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    backgroundColor: colors.canvas,
  },
  nonFocusableTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.inkPrimary,
  },
  scroll: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
    gap: spacing.xl,
  },
  section: {
    gap: spacing.sm,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.inkSecondary,
    paddingHorizontal: spacing.xs,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  footer: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.inkMuted,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
});
