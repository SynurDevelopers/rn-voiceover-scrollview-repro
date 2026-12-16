import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { FocusGroup } from '../src/components/focusable';
import { SettingRow } from '../src/components/SettingRow';
import { shoppingHistory } from '../src/data/shoppingHistory';
import { colors, radii, spacing } from '../src/theme/tokens';

export default function ShoppingHistoryScreen() {
  const router = useRouter();

  return (
    <FocusGroup style={styles.screen}>
      <ScrollView
        testID="shopping-history-scroll-view"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.content}
      >
        <Text accessibilityRole="header" style={styles.heading}>December</Text>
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
              onPress={() => router.push({ pathname: '/receipt/[id]', params: { id: trip.id } })}
              isLast={index === shoppingHistory.length - 1}
            />
          ))}
        </View>
      </ScrollView>
    </FocusGroup>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  heading: { fontSize: 22, fontWeight: '700', color: colors.inkPrimary },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    overflow: 'hidden',
  },
});
