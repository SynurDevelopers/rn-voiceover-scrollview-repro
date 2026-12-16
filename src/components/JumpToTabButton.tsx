import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { useNavigation } from 'expo-router';
import type { NavigationProp, ParamListBase } from 'expo-router/react-navigation';
import { Ionicons } from '@expo/vector-icons';
import { FocusablePressable } from './focusable';
import { colors, MIN_TOUCH_TARGET, radii, spacing } from '../theme/tokens';

export type TabRouteName = '(groceries)' | '(settings)';

type JumpToTabButtonProps = {
  tab: TabRouteName;
  title: string;
  testID: string;
};

/**
 * Switches tabs by route name so the target tab's stack keeps its current depth
 * (navigating to a stack path would pop that stack back to the requested screen).
 */
export function JumpToTabButton({ tab, title, testID }: JumpToTabButtonProps) {
  const navigation = useNavigation<NavigationProp<ParamListBase>>();

  return (
    <FocusablePressable
      onPress={() => navigation.navigate(tab)}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={title}
      testID={testID}
    >
      <Ionicons name="swap-horizontal" size={18} color={colors.accentInk} />
      <Text style={styles.title}>{title}</Text>
    </FocusablePressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: radii.md,
    backgroundColor: colors.accentSoft,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.accentInk,
  },
  pressed: {
    opacity: 0.72,
  },
});
