import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { FlashList, type ListRenderItemInfo } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { FocusGroup } from '../../../src/components/focusable';
import { GroceriesListHeader } from '../../../src/components/GroceriesListHeader';
import { GroceryRow } from '../../../src/components/GroceryRow';
import { createListEngineLifecycleRef } from '../../../src/debug/voiceOverLog';
import { GroceryListRow } from '../../../src/state/groceryReducer';
import { useGroceries } from '../../../src/state/GroceryContext';
import { colors, radii, spacing } from '../../../src/theme/tokens';

function GroceriesSectionHeader({ title, count }: { title: string; count: number }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle} accessibilityRole="header">
        {title}
      </Text>
      <Text style={styles.sectionCount}>{count}</Text>
    </View>
  );
}

function GroceriesEmptyState() {
  return (
    <View style={styles.emptyCard}>
      <Ionicons name="checkmark-circle-outline" size={28} color={colors.accent} />
      <Text style={styles.emptyTitle}>Nothing left in this view</Text>
      <Text style={styles.emptySubtitle}>
        Add an item above or enable Show Checked Items in Settings.
      </Text>
    </View>
  );
}

const LOG_FLASHLIST_LIFECYCLE = createListEngineLifecycleRef('flashlist');
const LOG_SCROLLVIEW_LIFECYCLE = createListEngineLifecycleRef('scrollview');

const extractRowKey = (row: GroceryListRow) => row.key;
const getRowType = (row: GroceryListRow) => row.type;

export default function GroceriesScreen() {
  const router = useRouter();
  const {
    state,
    sections,
    flattenedRows,
    counts,
    toggleItem,
    addItem,
    setCategory,
    setShortListMode,
    setListEngine,
  } = useGroceries();
  const [draftName, setDraftName] = useState('');

  const handleAdd = useCallback(() => {
    const trimmed = draftName.trim();
    if (!trimmed) {
      return;
    }
    addItem(trimmed);
    setDraftName('');
  }, [addItem, draftName]);

  const handleOpenDetail = useCallback(
    (id: string) => {
      router.push(`/(tabs)/(groceries)/item/${id}`);
    },
    [router]
  );

  const renderFlashListRow = useCallback(
    ({ item }: ListRenderItemInfo<GroceryListRow>) => {
      if (item.type === 'section-header') {
        return <GroceriesSectionHeader title={item.title} count={item.count} />;
      }

      return (
        <View
          style={[
            styles.cardRow,
            item.isFirstInSection && styles.cardRowFirst,
            item.isLastInSection && styles.cardRowLast,
          ]}
        >
          <GroceryRow
            item={item.item}
            isLast={item.isLastInSection}
            onToggle={toggleItem}
            onOpenDetail={handleOpenDetail}
          />
        </View>
      );
    },
    [handleOpenDetail, toggleItem]
  );

  const { shortListMode, listEngine, keyboardFocusWrappers } = state.settings;

  const headerElement = (
    <GroceriesListHeader
      listEngine={listEngine}
      onSelectEngine={setListEngine}
      shortListMode={shortListMode}
      onSelectShortListMode={setShortListMode}
      totalItemsCount={state.items.length}
      counts={counts}
      selectedCategory={state.selectedCategory}
      onSelectCategory={setCategory}
      draftName={draftName}
      onChangeDraftName={setDraftName}
      onAddItem={handleAdd}
      keyboardFocusWrappers={keyboardFocusWrappers}
    />
  );

  const emptyElement = <GroceriesEmptyState />;

  return (
    <FocusGroup style={styles.screen} testID="groceries-focus-group">
      {listEngine === 'flashlist' ? (
        <FlashList<GroceryListRow>
          testID="groceries-flash-list"
          ref={LOG_FLASHLIST_LIFECYCLE}
          {...SHARED_SCROLL_PROPS}
          data={flattenedRows}
          keyExtractor={extractRowKey}
          getItemType={getRowType}
          renderItem={renderFlashListRow}
          ListHeaderComponent={headerElement}
          ListEmptyComponent={emptyElement}
        />
      ) : (
        <ScrollView
          testID="groceries-scroll-view"
          ref={LOG_SCROLLVIEW_LIFECYCLE}
          {...SHARED_SCROLL_PROPS}
        >
          {headerElement}

          {sections.length === 0 ? (
            emptyElement
          ) : (
            sections.map((section) => (
              <View key={section.title} style={styles.section}>
                {!shortListMode ? (
                  <GroceriesSectionHeader title={section.title} count={section.items.length} />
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
      )}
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
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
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
  cardRow: {
    backgroundColor: colors.surface,
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  cardRowFirst: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopLeftRadius: radii.card,
    borderTopRightRadius: radii.card,
    overflow: 'hidden',
  },
  cardRowLast: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomLeftRadius: radii.card,
    borderBottomRightRadius: radii.card,
    marginBottom: spacing.lg,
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

const SHARED_SCROLL_PROPS = {
  contentInsetAdjustmentBehavior: 'automatic' as const,
  keyboardShouldPersistTaps: 'handled' as const,
  style: styles.scroll,
  contentContainerStyle: styles.content,
};
