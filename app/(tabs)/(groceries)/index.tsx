import React, { useCallback, useContext, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { FlashList, type ListRenderItemInfo } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { FocusGroup, FocusablePressable } from '../../../src/components/focusable';
import { GroceriesListHeader } from '../../../src/components/GroceriesListHeader';
import { GroceryRow } from '../../../src/components/GroceryRow';
import { createListEngineLifecycleRef } from '../../../src/debug/voiceOverLog';
import {
  FocusRestorePlaceholder,
  useScreenFocusRestore,
} from '../../../src/hooks/useScreenFocusRestore';
import { GroceryListRow } from '../../../src/state/groceryReducer';
import { useGroceries } from '../../../src/state/GroceryContext';
import { colors, MIN_TOUCH_TARGET, radii, spacing } from '../../../src/theme/tokens';

function GroceriesSectionHeader({
  title,
  count,
  hiddenFromVoiceOver,
}: {
  title: string;
  count: number;
  hiddenFromVoiceOver: boolean;
}) {
  return (
    <View
      style={styles.sectionHeader}
      accessible={false}
      accessibilityElementsHidden={hiddenFromVoiceOver}
      importantForAccessibility={hiddenFromVoiceOver ? 'no-hide-descendants' : 'auto'}
    >
      <Text
        style={styles.sectionTitle}
        accessibilityRole={hiddenFromVoiceOver ? undefined : 'header'}
      >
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
  const insets = useContext(SafeAreaInsetsContext);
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

  const handleOpenHistory = useCallback(() => {
    router.push('/shopping-history');
  }, [router]);

  const { shortListMode, listEngine, keyboardFocusWrappers, nonFocusableHeader, focusRestore } =
    state.settings;
  const firstRowRef = useRef<View | null>(null);
  const { isWaiting: isFocusRestoreWaiting } = useScreenFocusRestore({
    screenId: 'groceries',
    enabled: focusRestore,
    targetRef: firstRowRef,
  });

  const firstItemId = useMemo(() => {
    const firstItemRow = flattenedRows.find((row) => row.type === 'item');
    return firstItemRow?.type === 'item' ? firstItemRow.item.id : null;
  }, [flattenedRows]);

  const renderFlashListRow = useCallback(
    ({ item, index }: ListRenderItemInfo<GroceryListRow>) => {
      if (item.type === 'section-header') {
        return (
          <GroceriesSectionHeader
            title={item.title}
            count={item.count}
            hiddenFromVoiceOver={nonFocusableHeader}
          />
        );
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
            focusTargetRef={item.item.id === firstItemId ? firstRowRef : undefined}
            orderId={`groceries-row-${index}`}
          />
        </View>
      );
    },
    [firstItemId, handleOpenDetail, nonFocusableHeader, toggleItem]
  );

  const controlsElement = (
    <View style={nonFocusableHeader ? styles.footerControls : undefined}>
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

      <FocusablePressable
        onPress={handleOpenHistory}
        style={({ pressed }) => [styles.historyJump, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel="Open Shopping History full-screen stack"
        testID="groceries-open-shopping-history"
      >
        <Ionicons name="receipt-outline" size={18} color={colors.accentInk} />
        <Text style={styles.historyJumpText}>Open Shopping History (Full-Screen Stack)</Text>
        <Ionicons name="chevron-forward" size={16} color={colors.inkMuted} />
      </FocusablePressable>
    </View>
  );

  const emptyElement = <GroceriesEmptyState />;
  const topInset = nonFocusableHeader ? (insets?.top ?? 0) : 0;

  const staticHeaderElement = (
    <View
      style={[styles.nonFocusableHeader, { paddingTop: topInset + spacing.xs }]}
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID="groceries-nonfocusable-header"
    >
      <Text style={styles.nonFocusableTitle}>Groceries</Text>
      <Text style={styles.nonFocusableMeta}>
        {counts.remaining} left · {listEngine === 'flashlist' ? 'FlashList' : 'ScrollView'}
      </Text>
    </View>
  );

  return (
    <FocusGroup style={styles.screen} testID="groceries-focus-group">
      <FocusRestorePlaceholder visible={isFocusRestoreWaiting} screenId="groceries" />

      {listEngine === 'flashlist' ? (
        <FlashList<GroceryListRow>
          testID="groceries-flash-list"
          ref={LOG_FLASHLIST_LIFECYCLE}
          {...SHARED_SCROLL_PROPS}
          data={flattenedRows}
          keyExtractor={extractRowKey}
          getItemType={getRowType}
          renderItem={renderFlashListRow}
          ListHeaderComponent={nonFocusableHeader ? staticHeaderElement : controlsElement}
          ListFooterComponent={nonFocusableHeader ? controlsElement : undefined}
          ListEmptyComponent={emptyElement}
        />
      ) : (
        <ScrollView
          testID="groceries-scroll-view"
          ref={LOG_SCROLLVIEW_LIFECYCLE}
          {...SHARED_SCROLL_PROPS}
        >
          {nonFocusableHeader ? staticHeaderElement : controlsElement}

          {sections.length === 0 ? (
            emptyElement
          ) : (
            sections.map((section) => (
              <View key={section.title} style={styles.section}>
                {!shortListMode ? (
                  <GroceriesSectionHeader
                    title={section.title}
                    count={section.items.length}
                    hiddenFromVoiceOver={nonFocusableHeader}
                  />
                ) : null}

                <View style={styles.card}>
                  {section.items.map((item, idx) => (
                    <GroceryRow
                      key={item.id}
                      item={item}
                      isLast={idx === section.items.length - 1}
                      onToggle={toggleItem}
                      onOpenDetail={handleOpenDetail}
                      focusTargetRef={item.id === firstItemId ? firstRowRef : undefined}
                      orderId={`groceries-row-${item.id}`}
                    />
                  ))}
                </View>
              </View>
            ))
          )}

          {nonFocusableHeader ? controlsElement : null}
        </ScrollView>
      )}
    </FocusGroup>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  nonFocusableHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingBottom: spacing.md,
  },
  nonFocusableTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.inkPrimary,
  },
  nonFocusableMeta: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.inkSecondary,
    fontVariant: ['tabular-nums'],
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
  footerControls: {
    marginTop: spacing.md,
  },
  historyJump: {
    minHeight: MIN_TOUCH_TARGET,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  historyJumpText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: colors.accentInk,
  },
  pressed: {
    opacity: 0.72,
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
