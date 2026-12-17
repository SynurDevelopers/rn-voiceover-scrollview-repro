import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { FocusablePressable, FocusGroup } from '../../../../src/components/focusable';
import { useGroceries } from '../../../../src/state/GroceryContext';
import { colors, MIN_TOUCH_TARGET, radii, spacing } from '../../../../src/theme/tokens';

export default function GroceryItemDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { state, toggleItem } = useGroceries();

  const item = state.items.find((entry) => entry.id === id);

  if (!item) {
    return (
      <View style={styles.missingWrap}>
        <Text style={styles.missingTitle}>Item not found</Text>
        <FocusablePressable
          onPress={() => router.back()}
          style={styles.primaryButton}
          accessibilityRole="button"
          accessibilityLabel="Back to grocery list"
        >
          <Text style={styles.primaryButtonText}>Back to Groceries</Text>
        </FocusablePressable>
      </View>
    );
  }

  return (
    <FocusGroup style={styles.screen} testID="item-detail-focus-group">
      <ScrollView
        testID="item-detail-scroll-view"
        style={styles.scroll}
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
      >
        <Stack.Screen options={{ title: item.name }} />
        <View style={styles.heroCard}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{item.category}</Text>
          </View>
          <Text style={styles.title} accessibilityRole="header">
            {item.name}
          </Text>
          <Text style={styles.meta}>
            {item.quantity} · {item.aisle}
          </Text>

          <FocusablePressable
            onPress={() => toggleItem(item.id)}
            style={({ pressed }) => [
              styles.statusButton,
              item.checked ? styles.statusButtonChecked : styles.statusButtonPending,
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityState={{ selected: item.checked }}
            accessibilityLabel={
              item.checked ? 'Marked as purchased. Tap to mark needed.' : 'Mark item as purchased'
            }
            testID="detail-toggle-purchased"
          >
            <Ionicons
              name={item.checked ? 'checkmark-circle' : 'ellipse-outline'}
              size={20}
              color={item.checked ? colors.surface : colors.accentInk}
            />
            <Text
              style={[
                styles.statusButtonText,
                item.checked ? styles.statusButtonTextChecked : styles.statusButtonTextPending,
              ]}
            >
              {item.checked ? 'Purchased' : 'Mark as Purchased'}
            </Text>
          </FocusablePressable>
        </View>

        <FocusablePressable
          onPress={() => router.push(`/(tabs)/(groceries)/item/${item.id}/notes`)}
          style={({ pressed }) => [styles.notesCard, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="Shopping notes"
          accessibilityValue={{ text: item.notes }}
          accessibilityHint="Opens the notes editor"
          testID="detail-open-notes"
        >
          <View style={styles.notesPreview}>
            <Text style={styles.sectionLabel}>Shopping Notes</Text>
            <Text style={styles.notesText} numberOfLines={2}>
              {item.notes}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.inkMuted} />
        </FocusablePressable>

        <FocusablePressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="Return to grocery list"
          testID="detail-back-button"
        >
          <Ionicons name="arrow-back" size={18} color={colors.accentInk} />
          <Text style={styles.secondaryButtonText}>Back to Grocery List</Text>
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
  },
  missingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    backgroundColor: colors.canvas,
    gap: spacing.md,
  },
  missingTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.inkPrimary,
  },
  heroCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.xl,
    gap: spacing.sm,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.accentSoft,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.accentInk,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.inkPrimary,
    marginTop: spacing.xs,
  },
  meta: {
    fontSize: 15,
    color: colors.inkSecondary,
  },
  statusButton: {
    marginTop: spacing.md,
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  statusButtonChecked: {
    backgroundColor: colors.accent,
  },
  statusButtonPending: {
    backgroundColor: colors.accentSoft,
  },
  statusButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  statusButtonTextChecked: {
    color: colors.surface,
  },
  statusButtonTextPending: {
    color: colors.accentInk,
  },
  notesCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  notesPreview: {
    flex: 1,
    gap: spacing.xs,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.inkSecondary,
  },
  notesText: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.inkPrimary,
  },
  primaryButton: {
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: spacing.xl,
    borderRadius: radii.md,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.surface,
  },
  secondaryButton: {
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
  secondaryButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.accentInk,
  },
  pressed: {
    opacity: 0.72,
  },
});
