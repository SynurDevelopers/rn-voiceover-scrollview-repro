import React, { useCallback } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { FlashList, type ListRenderItemInfo } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { FocusGroup } from '../src/components/focusable';
import { SettingRow } from '../src/components/SettingRow';
import { shoppingHistory } from '../src/data/shoppingHistory';
import { useGroceries } from '../src/state/GroceryContext';
import { colors, radii, spacing } from '../src/theme/tokens';

type ShoppingTrip = (typeof shoppingHistory)[number];

const extractTripKey = (trip: ShoppingTrip) => trip.id;

export default function ShoppingHistoryScreen() {
  const router = useRouter();
  const { state } = useGroceries();
  const { listEngine, nonFocusableHeader } = state.settings;

  const handleOpenReceipt = useCallback(
    (id: string) => {
      router.push({ pathname: '/receipt/[id]', params: { id } });
    },
    [router]
  );

  const renderTripRow = useCallback(
    ({ item: trip, index }: ListRenderItemInfo<ShoppingTrip>) => {
      const isFirst = index === 0;
      const isLast = index === shoppingHistory.length - 1;
      return (
        <View
          style={[
            styles.cardRow,
            isFirst && styles.cardRowFirst,
            isLast && styles.cardRowLast,
          ]}
        >
          <SettingRow
            testID={`receipt-${trip.id}`}
            kind="link"
            icon="receipt-outline"
            title={trip.store}
            accessibilityLabel={`${trip.store}, ${trip.date}, ${trip.total}`}
            subtitle={`${trip.date} · ${trip.items.length} items`}
            valueLabel={trip.total}
            onPress={() => handleOpenReceipt(trip.id)}
            isLast={isLast}
          />
        </View>
      );
    },
    [handleOpenReceipt]
  );

  const monthHeading = (
    <View
      accessible={false}
      accessibilityElementsHidden={nonFocusableHeader}
      importantForAccessibility={nonFocusableHeader ? 'no-hide-descendants' : 'auto'}
      style={styles.headingWrap}
    >
      <Text
        accessibilityRole={nonFocusableHeader ? undefined : 'header'}
        style={styles.heading}
      >
        December
      </Text>
    </View>
  );

  return (
    <FocusGroup style={styles.screen}>
      {listEngine === 'flashlist' ? (
        <FlashList<ShoppingTrip>
          testID="shopping-history-flash-list"
          style={styles.scroll}
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={styles.content}
          data={shoppingHistory}
          keyExtractor={extractTripKey}
          renderItem={renderTripRow}
          ListHeaderComponent={monthHeading}
        />
      ) : (
        <ScrollView
          testID="shopping-history-scroll-view"
          style={styles.scroll}
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={styles.content}
        >
          {monthHeading}
          <View style={styles.card}>
            {shoppingHistory.map((trip, index) => (
              <SettingRow
                key={trip.id}
                testID={`receipt-${trip.id}`}
                kind="link"
                icon="receipt-outline"
                title={trip.store}
                accessibilityLabel={`${trip.store}, ${trip.date}, ${trip.total}`}
                subtitle={`${trip.date} · ${trip.items.length} items`}
                valueLabel={trip.total}
                onPress={() => handleOpenReceipt(trip.id)}
                isLast={index === shoppingHistory.length - 1}
              />
            ))}
          </View>
        </ScrollView>
      )}
    </FocusGroup>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  scroll: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  headingWrap: { marginBottom: spacing.md },
  heading: { fontSize: 22, fontWeight: '700', color: colors.inkPrimary },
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
    overflow: 'hidden',
  },
});
