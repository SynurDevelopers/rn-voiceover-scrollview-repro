import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { FocusGroup } from '../../src/components/focusable';
import { formatPrice, shoppingHistory } from '../../src/data/shoppingHistory';
import { colors, radii, spacing } from '../../src/theme/tokens';

export default function ReceiptScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const trip = shoppingHistory.find((purchase) => purchase.id === id);

  return (
    <FocusGroup style={styles.screen}>
      <ScrollView
        testID="receipt-scroll-view"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.content}
      >
        {trip ? (
          <View style={styles.receipt}>
            <Text accessibilityRole="header" style={styles.store}>{trip.store}</Text>
            <Text style={styles.date}>{trip.date}</Text>
            {trip.items.map((item) => (
              <View key={item.name} accessible style={styles.row}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.price}>{formatPrice(item.cents)}</Text>
              </View>
            ))}
            <View accessible style={styles.row}>
              <Text style={[styles.name, styles.total]}>Total</Text>
              <Text style={[styles.price, styles.total]}>{trip.total}</Text>
            </View>
          </View>
        ) : (
          <Text style={styles.name}>Receipt unavailable.</Text>
        )}
      </ScrollView>
    </FocusGroup>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  receipt: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  store: { color: colors.inkPrimary, fontWeight: '700', fontSize: 22, marginTop: spacing.sm },
  date: { color: colors.inkSecondary, marginTop: spacing.xs, marginBottom: spacing.lg },
  row: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  name: { flex: 1, fontSize: 16, color: colors.inkPrimary },
  price: { fontVariant: ['tabular-nums'], fontSize: 16, color: colors.inkSecondary },
  total: { fontSize: 18, fontWeight: '700', color: colors.accentInk },
});
