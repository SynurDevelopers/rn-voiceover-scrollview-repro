import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { GroceryItem } from '../data/demoGroceries';
import { FocusablePressable } from './focusable';
import { colors, MIN_TOUCH_TARGET, radii, spacing } from '../theme/tokens';

interface GroceryRowProps {
  item: GroceryItem;
  isLast: boolean;
  onToggle: (id: string) => void;
  onOpenDetail: (id: string) => void;
  focusTargetRef?: React.RefObject<View | null>;
  orderId?: string;
}

export function GroceryRow({
  item,
  isLast,
  onToggle,
  onOpenDetail,
  focusTargetRef,
  orderId,
}: GroceryRowProps) {
  return (
    <View style={[styles.row, !isLast && styles.rowBorder]}>
      <FocusablePressable
        onPress={() => onToggle(item.id)}
        style={styles.checkboxHit}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: item.checked }}
        accessibilityLabel={`${item.name}, purchased`}
        testID={`checkbox-${item.id}`}
      >
        <View style={[styles.checkbox, item.checked && styles.checkboxChecked]}>
          {item.checked ? <Ionicons name="checkmark" size={14} color={colors.surface} /> : null}
        </View>
      </FocusablePressable>

      <FocusablePressable
        focusTargetRef={focusTargetRef}
        orderId={orderId}
        onPress={() => onOpenDetail(item.id)}
        containerStyle={styles.detailContainer}
        style={({ pressed }) => [styles.detailHit, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel={`${item.name}, ${item.quantity}${item.checked ? ', purchased' : ''}`}
        accessibilityHint="Opens item details"
        testID={`item-row-${item.id}`}
      >
        <View style={styles.textBlock}>
          <Text style={[styles.name, item.checked && styles.nameChecked]} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={styles.categoryMeta} numberOfLines={1}>
            {item.category}
          </Text>
        </View>

        <View style={styles.trailing}>
          <Text style={[styles.quantity, item.checked && styles.quantityChecked]}>
            {item.quantity}
          </Text>
          <Ionicons name="chevron-forward" size={16} color={colors.inkMuted} />
        </View>
      </FocusablePressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    paddingRight: spacing.md,
  },
  rowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  checkboxHit: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    marginLeft: spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: radii.pill,
    borderWidth: 1.75,
    borderColor: colors.inkMuted,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  checkboxChecked: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  detailContainer: {
    flex: 1,
  },
  detailHit: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: MIN_TOUCH_TARGET,
    paddingVertical: spacing.sm,
    paddingLeft: spacing.xs,
    gap: spacing.md,
  },
  pressed: {
    opacity: 0.65,
  },
  textBlock: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: '500',
    color: colors.inkPrimary,
  },
  nameChecked: {
    color: colors.inkMuted,
    textDecorationLine: 'line-through',
  },
  categoryMeta: {
    fontSize: 12,
    color: colors.inkSecondary,
    marginTop: 2,
  },
  trailing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  quantity: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.inkSecondary,
    fontVariant: ['tabular-nums'],
  },
  quantityChecked: {
    color: colors.inkMuted,
  },
});
