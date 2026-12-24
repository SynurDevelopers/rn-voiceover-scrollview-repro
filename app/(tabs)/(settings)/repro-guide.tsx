import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { FocusablePressable, FocusGroup } from '../../../src/components/focusable';
import { SettingRow } from '../../../src/components/SettingRow';
import { colors, MIN_TOUCH_TARGET, radii, spacing } from '../../../src/theme/tokens';

const REPRO_STEPS = [
  'Enable VoiceOver in iOS Settings (optional: enable Caption Panel).',
  'Open the Groceries tab (Stack A) and pick an Engine (FlashList or ScrollView) and Length (Full for multi-page or Short for single-page). In Settings, set Keyboard Focus Wrappers on or off; the Groceries header shows the current value.',
  'Switch to the Settings tab (Stack B) so Stack A remains mounted in memory.',
  'Switch back to the Groceries tab without scrolling.',
  'Wait 1–2 seconds after VoiceOver focus lands on the screen and listen for "Page X of Y". Repeat across the matrix below.',
] as const;

const DEEP_NAVIGATION_PATHS = [
  'Settings → Shopping History → Receipt leaves the tabs. Open the 1 December receipt at the bottom. Go back twice, pausing for 10 seconds after each Back without touching the screen.',
  'Groceries -> item -> Shopping Notes (3 levels), then pop back one level at a time; each back button names the level below.',
  'Settings -> Repro Guide -> Pinned Environment (3 levels), then pop back one level at a time.',
  'From Shopping Notes tap Jump to Settings tab, and from Pinned Environment tap Jump to Groceries tab: the other stack stays deep underneath.',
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

const WRAPPERS_DIMENSION_NOTE =
  'Run every cell twice: Keyboard Focus Wrappers On (default, as in an app using react-native-external-keyboard) and Off (plain Pressable and TextInput with the same accessibility props).';

const INTERPRETATION_NOTES = [
  'Both FlashList & ScrollView reproduce -> points to React Native ScrollView / Fabric, react-native-screens, Expo Router, or iOS 27 UIKit.',
  'FlashList only reproduces -> isolates a FlashList v2 trigger (for example, default maintainVisibleContentPosition or <ScrollAnchor>).',
  'Full only reproduces -> ties the trigger to scrollable multi-page content rather than single-page containers.',
  'Neither reproduces -> points to something outside this minimal two-stack topology.',
  'Stale focus only with wrappers on -> points at react-native-external-keyboard: check the stale focus line for kbWrapper=RNCEKV….',
  'Stale focus with wrappers both on and off -> points at the screens (react-native-screens, Expo Router) or iOS 27 UIKit, not the library.',
  'Wrappers off removes the library views from the tree, but the library stays linked: its UIViewController and RCTEnhancedScrollView extensions apply in every build. A library-free baseline needs a build without the package.',
  'Dev builds log each VoiceOver focus, announcement and navigation event as a [VO …ms] line in Metro and Console.app; inWindow=false on a focus line means VoiceOver focused a view that has left the screen.',
] as const;

export default function ReproGuideScreen() {
  const router = useRouter();

  return (
    <FocusGroup style={styles.screen} testID="repro-guide-focus-group">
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
            Deep Navigation Paths
          </Text>
          {DEEP_NAVIGATION_PATHS.map((path) => (
            <Text key={path} style={styles.noteText}>
              • {path}
            </Text>
          ))}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle} accessibilityRole="header">
            Isolation Matrix: engine × length × wrappers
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
          <Text style={styles.noteText}>{WRAPPERS_DIMENSION_NOTE}</Text>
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
            Device status (iPhone SE 3rd gen, iOS 27.2.1): reproduces the ~0.75s iOS 27.2 deferred
            focus jump (matching Apple Settings and Phone); plain mounted FlashList and ScrollView
            screens log zero scrollStatusQuery calls and no unsolicited "Page X of Y" on return.
          </Text>
        </View>

        <View style={styles.linkCard}>
          <SettingRow
            kind="link"
            icon="hardware-chip-outline"
            title="Pinned Environment"
            subtitle="Versions this build pins (third stack level)"
            onPress={() => router.push('/(tabs)/(settings)/environment')}
            isLast
            testID="link-environment"
          />
        </View>

        <FocusablePressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="Back to settings"
          testID="repro-guide-back"
        >
          <Ionicons name="arrow-back" size={18} color={colors.accentInk} />
          <Text style={styles.backButtonText}>Back to Settings</Text>
        </FocusablePressable>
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
  linkCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    overflow: 'hidden',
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
  specBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    paddingBottom: spacing.sm,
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
