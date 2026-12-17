import React from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FocusablePressable } from './focusable';
import { colors, MIN_TOUCH_TARGET, spacing } from '../theme/tokens';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

interface SwitchSettingRowProps {
  kind: 'switch';
  icon: IconName;
  title: string;
  subtitle?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  isLast?: boolean;
  testID?: string;
}

interface LinkSettingRowProps {
  kind: 'link';
  accessibilityLabel?: string;
  icon: IconName;
  title: string;
  subtitle?: string;
  valueLabel?: string;
  onPress: () => void;
  destructive?: boolean;
  isLast?: boolean;
  testID?: string;
}

export type SettingRowProps = SwitchSettingRowProps | LinkSettingRowProps;

export function SettingRow(props: SettingRowProps) {
  if (props.kind === 'switch') {
    return (
      <View
        style={[styles.row, !props.isLast && styles.rowBorder]}
        accessible={false}
      >
        <View
          style={styles.iconWrap}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <Ionicons name={props.icon} size={20} color={colors.accent} />
        </View>
        <View
          style={styles.textBlock}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <Text style={styles.title}>{props.title}</Text>
          {props.subtitle ? <Text style={styles.subtitle}>{props.subtitle}</Text> : null}
        </View>
        <Switch
          value={props.value}
          onValueChange={props.onValueChange}
          trackColor={{ false: colors.border, true: colors.accent }}
          thumbColor={colors.surface}
          accessibilityLabel={props.title}
          accessibilityHint={props.subtitle}
          testID={props.testID}
        />
      </View>
    );
  }

  return (
    <FocusablePressable
      onPress={props.onPress}
      style={({ pressed }) => [
        styles.row,
        !props.isLast && styles.rowBorder,
        pressed && styles.pressed,
      ]}
      accessibilityRole="button"
      accessibilityLabel={
        props.accessibilityLabel ?? (props.valueLabel ? `${props.title}, ${props.valueLabel}` : props.title)
      }
      accessibilityHint={props.subtitle}
      testID={props.testID}
    >
      <View style={styles.iconWrap}>
        <Ionicons
          name={props.icon}
          size={20}
          color={props.destructive ? colors.danger : colors.accent}
        />
      </View>
      <View style={styles.textBlock}>
        <Text style={[styles.title, props.destructive && styles.destructiveTitle]}>
          {props.title}
        </Text>
        {props.subtitle ? <Text style={styles.subtitle}>{props.subtitle}</Text> : null}
      </View>
      <View style={styles.trailing}>
        {props.valueLabel ? <Text style={styles.valueLabel}>{props.valueLabel}</Text> : null}
        {!props.destructive ? (
          <Ionicons name="chevron-forward" size={16} color={colors.inkMuted} />
        ) : null}
      </View>
    </FocusablePressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: Math.max(56, MIN_TOUCH_TARGET),
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  rowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  pressed: {
    opacity: 0.65,
  },
  iconWrap: {
    width: 28,
    alignItems: 'center',
  },
  textBlock: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '500',
    color: colors.inkPrimary,
  },
  destructiveTitle: {
    color: colors.danger,
  },
  subtitle: {
    fontSize: 13,
    color: colors.inkSecondary,
    marginTop: 2,
  },
  trailing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  valueLabel: {
    fontSize: 14,
    color: colors.inkSecondary,
  },
});
