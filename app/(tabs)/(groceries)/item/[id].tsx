import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useGroceries } from '../../../../src/state/GroceryContext';
import { colors, MIN_TOUCH_TARGET, radii, spacing } from '../../../../src/theme/tokens';

export default function GroceryItemDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { state, toggleItem, updateItemNotes } = useGroceries();

  const item = state.items.find((entry) => entry.id === id);

  if (!item) {
    return (
      <View style={styles.missingWrap}>
        <Text style={styles.missingTitle}>Item not found</Text>
        <Pressable
          onPress={() => router.back()}
          style={styles.primaryButton}
          accessibilityRole="button"
          accessibilityLabel="Back to grocery list"
        >
          <Text style={styles.primaryButtonText}>Back to Groceries</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView
      testID="item-detail-scroll-view"
      style={styles.scroll}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
    >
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

        <Pressable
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
        </Pressable>
      </View>

      <View style={styles.notesCard}>
        <Text style={styles.sectionLabel}>Shopping Notes</Text>
        <TextInput
          value={item.notes}
          onChangeText={(text) => updateItemNotes(item.id, text)}
          multiline
          placeholder="Add notes for this item..."
          placeholderTextColor={colors.inkMuted}
          style={styles.notesInput}
          accessibilityLabel="Shopping notes"
          testID="detail-notes-input"
        />
      </View>

      <Pressable
        onPress={() => router.back()}
        style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel="Return to grocery list"
        testID="detail-back-button"
      >
        <Ionicons name="arrow-back" size={18} color={colors.accentInk} />
        <Text style={styles.secondaryButtonText}>Back to Grocery List</Text>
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
    gap: spacing.sm,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.inkSecondary,
  },
  notesInput: {
    minHeight: 88,
    fontSize: 15,
    lineHeight: 22,
    color: colors.inkPrimary,
    textAlignVertical: 'top',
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
