import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { GROCERY_CATEGORIES } from '../../../src/data/demoGroceries';
import { GroceryRow } from '../../../src/components/GroceryRow';
import { CategoryFilter } from '../../../src/state/groceryReducer';
import { useGroceries } from '../../../src/state/GroceryContext';
import { colors, MIN_TOUCH_TARGET, radii, spacing } from '../../../src/theme/tokens';

const CATEGORY_FILTERS: readonly CategoryFilter[] = ['All', ...GROCERY_CATEGORIES];

export default function GroceriesScreen() {
  const router = useRouter();
  const {
    state,
    sections,
    counts,
    toggleItem,
    addItem,
    setCategory,
    setShortListMode,
  } = useGroceries();
  const [draftName, setDraftName] = useState('');

  const handleAdd = () => {
    const trimmed = draftName.trim();
    if (!trimmed) {
      return;
    }
    addItem(trimmed);
    setDraftName('');
  };

  const handleOpenDetail = (id: string) => {
    router.push(`/(tabs)/(groceries)/item/${id}`);
  };

  const { shortListMode } = state.settings;

  return (
    <ScrollView
      testID="groceries-scroll-view"
      style={styles.scroll}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.subtitle}>
            {counts.remaining} left · {counts.checked} checked
          </Text>
        </View>

        <View
          style={styles.modeToggle}
          accessibilityRole="radiogroup"
          accessibilityLabel="List length mode"
        >
          <Pressable
            onPress={() => setShortListMode(false)}
            style={[styles.modeOption, !shortListMode && styles.modeOptionActive]}
            accessibilityRole="radio"
            accessibilityState={{ selected: !shortListMode }}
            accessibilityLabel="Full list, scrollable multi-page"
            testID="mode-full-list"
          >
            <Text style={[styles.modeText, !shortListMode && styles.modeTextActive]}>
              Full (18)
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setShortListMode(true)}
            style={[styles.modeOption, shortListMode && styles.modeOptionActive]}
            accessibilityRole="radio"
            accessibilityState={{ selected: shortListMode }}
            accessibilityLabel="Short list, single-page non-scrollable"
            testID="mode-short-list"
          >
            <Text style={[styles.modeText, shortListMode && styles.modeTextActive]}>
              Short (4)
            </Text>
          </Pressable>
        </View>
      </View>

      {!shortListMode ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pillsRow}
          style={styles.pillsScroll}
        >
          {CATEGORY_FILTERS.map((category) => {
            const active = state.selectedCategory === category;
            return (
              <Pressable
                key={category}
                onPress={() => setCategory(category)}
                style={[styles.pill, active && styles.pillActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`Filter by ${category}`}
                testID={`filter-${category}`}
              >
                <Text style={[styles.pillText, active && styles.pillTextActive]}>
                  {category}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      <View style={styles.addRow}>
        <TextInput
          value={draftName}
          onChangeText={setDraftName}
          placeholder="Add an item..."
          placeholderTextColor={colors.inkMuted}
          returnKeyType="done"
          onSubmitEditing={handleAdd}
          style={styles.addInput}
          accessibilityLabel="Add grocery item"
          testID="add-item-input"
        />
        <Pressable
          onPress={handleAdd}
          disabled={!draftName.trim()}
          style={({ pressed }) => [
            styles.addButton,
            !draftName.trim() && styles.addButtonDisabled,
            pressed && styles.pressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Add item to grocery list"
          testID="add-item-button"
        >
          <Ionicons name="add" size={20} color={colors.surface} />
        </Pressable>
      </View>

      {sections.length === 0 ? (
        <View style={styles.emptyCard}>
          <Ionicons name="checkmark-circle-outline" size={28} color={colors.accent} />
          <Text style={styles.emptyTitle}>Nothing left in this view</Text>
          <Text style={styles.emptySubtitle}>
            Add an item above or enable Show Checked Items in Settings.
          </Text>
        </View>
      ) : (
        sections.map((section) => (
          <View key={section.title} style={styles.section}>
            {!shortListMode ? (
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle} accessibilityRole="header">
                  {section.title}
                </Text>
                <Text style={styles.sectionCount}>{section.items.length}</Text>
              </View>
            ) : null}

            <View style={styles.card}>
              {section.items.map((item, idx) => (
                <GroceryRow
                  key={item.id}
                  item={item}
                  isLast={idx === section.items.length - 1}
                  onToggle={toggleItem}
                  onOpenDetail={handleOpenDetail}
                />
              ))}
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.inkSecondary,
    fontVariant: ['tabular-nums'],
  },
  modeToggle: {
    flexDirection: 'row',
    backgroundColor: colors.border,
    borderRadius: radii.pill,
    padding: 3,
  },
  modeOption: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
    minHeight: 32,
    justifyContent: 'center',
  },
  modeOptionActive: {
    backgroundColor: colors.surface,
  },
  modeText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.inkSecondary,
  },
  modeTextActive: {
    color: colors.accentInk,
  },
  pillsScroll: {
    marginBottom: spacing.md,
    marginHorizontal: -spacing.lg,
  },
  pillsRow: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  pill: {
    minHeight: 36,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
  },
  pillActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  pillText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.inkSecondary,
  },
  pillTextActive: {
    color: colors.surface,
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  addInput: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    fontSize: 15,
    color: colors.inkPrimary,
  },
  addButton: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    borderRadius: radii.md,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonDisabled: {
    backgroundColor: colors.inkMuted,
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.75,
  },
  section: {
    marginBottom: spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.inkSecondary,
  },
  sectionCount: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.inkMuted,
    fontVariant: ['tabular-nums'],
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.inkPrimary,
  },
  emptySubtitle: {
    fontSize: 14,
    color: colors.inkSecondary,
    textAlign: 'center',
  },
});
