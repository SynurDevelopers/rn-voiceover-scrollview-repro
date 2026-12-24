import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { FocusableTextInput, FocusGroup } from '../../../../../src/components/focusable';
import { JumpToTabButton } from '../../../../../src/components/JumpToTabButton';
import { useGroceries } from '../../../../../src/state/GroceryContext';
import { colors, radii, spacing } from '../../../../../src/theme/tokens';

export default function GroceryItemNotesScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, updateItemNotes } = useGroceries();

  const item = state.items.find((entry) => entry.id === id);

  return (
    <FocusGroup style={styles.screen} testID="item-notes-focus-group">
      <ScrollView
        testID="item-notes-scroll-view"
        style={styles.scroll}
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
      >
        {item ? (
          <View style={styles.card}>
            <Text style={styles.sectionLabel} accessibilityRole="header">
              {item.name}
            </Text>
            <FocusableTextInput
              value={item.notes}
              onChangeText={(text) => updateItemNotes(item.id, text)}
              multiline
              placeholder="Add notes for this item..."
              placeholderTextColor={colors.inkMuted}
              style={styles.notesInput}
              accessibilityLabel="Shopping notes"
              testID="notes-input"
            />
          </View>
        ) : (
          <Text style={styles.missingTitle}>Item not found</Text>
        )}

        <JumpToTabButton
          tab="(settings)"
          title="Jump to Settings tab"
          testID="notes-jump-to-settings"
        />
      </ScrollView>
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
    padding: spacing.lg,
    gap: spacing.lg,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.inkSecondary,
  },
  notesInput: {
    minHeight: 160,
    fontSize: 15,
    lineHeight: 22,
    color: colors.inkPrimary,
    textAlignVertical: 'top',
  },
  missingTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.inkPrimary,
  },
});
