import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { GROCERY_CATEGORIES } from '../data/demoGroceries';
import { CategoryFilter, ListEngine, SHORT_LIST_LIMIT } from '../state/groceryReducer';
import { colors, MIN_TOUCH_TARGET, radii, spacing } from '../theme/tokens';

const CATEGORY_FILTERS: readonly CategoryFilter[] = ['All', ...GROCERY_CATEGORIES];

export interface GroceriesListHeaderProps {
  listEngine: ListEngine;
  onSelectEngine: (engine: ListEngine) => void;
  shortListMode: boolean;
  onSelectShortListMode: (shortList: boolean) => void;
  totalItemsCount: number;
  counts: { total: number; remaining: number; checked: number };
  selectedCategory: CategoryFilter;
  onSelectCategory: (category: CategoryFilter) => void;
  draftName: string;
  onChangeDraftName: (text: string) => void;
  onAddItem: () => void;
}

export function GroceriesListHeader({
  listEngine,
  onSelectEngine,
  shortListMode,
  onSelectShortListMode,
  totalItemsCount,
  counts,
  selectedCategory,
  onSelectCategory,
  draftName,
  onChangeDraftName,
  onAddItem,
}: GroceriesListHeaderProps) {
  const isFlashList = listEngine === 'flashlist';

  return (
    <View>
      <View style={styles.engineRow}>
        <Text style={styles.engineLabel}>List engine</Text>

        <View
          style={styles.segmentedControl}
          accessibilityRole="radiogroup"
          accessibilityLabel="List scroll engine"
        >
          <Pressable
            onPress={() => onSelectEngine('flashlist')}
            style={[styles.segmentedOption, isFlashList && styles.segmentedOptionActive]}
            accessibilityRole="radio"
            accessibilityState={{ checked: isFlashList }}
            accessibilityLabel="FlashList engine, virtualized list"
            testID="engine-flashlist"
          >
            <Text style={[styles.segmentedText, isFlashList && styles.segmentedTextActive]}>
              FlashList
            </Text>
          </Pressable>
          <Pressable
            onPress={() => onSelectEngine('scrollview')}
            style={[styles.segmentedOption, !isFlashList && styles.segmentedOptionActive]}
            accessibilityRole="radio"
            accessibilityState={{ checked: !isFlashList }}
            accessibilityLabel="ScrollView engine, plain scroll container"
            testID="engine-scrollview"
          >
            <Text style={[styles.segmentedText, !isFlashList && styles.segmentedTextActive]}>
              ScrollView
            </Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.headerRow}>
        <View>
          <Text style={styles.subtitle}>
            {counts.remaining} left · {counts.checked} checked
          </Text>
        </View>

        <View
          style={styles.segmentedControl}
          accessibilityRole="radiogroup"
          accessibilityLabel="List length mode"
        >
          <Pressable
            onPress={() => onSelectShortListMode(false)}
            style={[styles.segmentedOption, !shortListMode && styles.segmentedOptionActive]}
            accessibilityRole="radio"
            accessibilityState={{ checked: !shortListMode }}
            accessibilityLabel="Full list, scrollable multi-page"
            testID="mode-full-list"
          >
            <Text style={[styles.segmentedText, !shortListMode && styles.segmentedTextActive]}>
              Full ({totalItemsCount})
            </Text>
          </Pressable>
          <Pressable
            onPress={() => onSelectShortListMode(true)}
            style={[styles.segmentedOption, shortListMode && styles.segmentedOptionActive]}
            accessibilityRole="radio"
            accessibilityState={{ checked: shortListMode }}
            accessibilityLabel="Short list, single-page non-scrollable"
            testID="mode-short-list"
          >
            <Text style={[styles.segmentedText, shortListMode && styles.segmentedTextActive]}>
              Short ({SHORT_LIST_LIMIT})
            </Text>
          </Pressable>
        </View>
      </View>

      {!shortListMode ? (
        <View style={styles.pillsWrap}>
          {CATEGORY_FILTERS.map((category) => {
            const active = selectedCategory === category;
            return (
              <Pressable
                key={category}
                onPress={() => onSelectCategory(category)}
                style={[styles.pill, active && styles.pillActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`Filter by ${category}`}
                testID={`filter-${category}`}
              >
                <Text style={[styles.pillText, active && styles.pillTextActive]}>{category}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      <View style={styles.addRow}>
        <TextInput
          value={draftName}
          onChangeText={onChangeDraftName}
          placeholder="Add an item..."
          placeholderTextColor={colors.inkMuted}
          returnKeyType="done"
          onSubmitEditing={onAddItem}
          style={styles.addInput}
          accessibilityLabel="Add grocery item"
          testID="add-item-input"
        />
        <Pressable
          onPress={onAddItem}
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
    </View>
  );
}

const styles = StyleSheet.create({
  engineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  engineLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.inkSecondary,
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
  segmentedControl: {
    flexDirection: 'row',
    backgroundColor: colors.border,
    borderRadius: radii.pill,
    padding: 3,
  },
  segmentedOption: {
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: 'center',
  },
  segmentedOptionActive: {
    backgroundColor: colors.surface,
  },
  segmentedText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.inkSecondary,
  },
  segmentedTextActive: {
    color: colors.accentInk,
  },
  pillsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  pill: {
    minHeight: MIN_TOUCH_TARGET,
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
    marginBottom: spacing.md,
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
});
