import {
  createInitialGroceryState,
  groceryReducer,
  selectGroupedSections,
  selectSummaryCounts,
  selectVisibleItems,
} from '../src/state/groceryReducer';

describe('groceryReducer', () => {
  it('initializes with 18 demo grocery items and multi-page grouped mode', () => {
    const state = createInitialGroceryState();
    expect(state.items).toHaveLength(18);
    expect(state.settings.shortListMode).toBe(false);
    expect(state.settings.groupByAisle).toBe(true);
    expect(state.settings.showCheckedItems).toBe(true);

    const sections = selectGroupedSections(state);
    expect(sections.map((s) => s.title)).toEqual([
      'Produce',
      'Dairy & Eggs',
      'Bakery',
      'Pantry',
    ]);
  });

  it('switches to short list mode with 4 single-page items in one card', () => {
    const initial = createInitialGroceryState();
    const filtered = groceryReducer(initial, { type: 'SET_CATEGORY', category: 'Bakery' });
    const shortState = groceryReducer(filtered, { type: 'SET_SHORT_LIST_MODE', value: true });

    expect(shortState.selectedCategory).toBe('All');
    expect(selectVisibleItems(shortState)).toHaveLength(4);

    const sections = selectGroupedSections(shortState);
    expect(sections).toHaveLength(1);
    expect(sections[0].title).toBe('Short List');
    expect(sections[0].items).toHaveLength(4);
  });

  it('toggles purchased state and hides checked items when showCheckedItems is false', () => {
    let state = createInitialGroceryState();
    const beforeCounts = selectSummaryCounts(state);
    expect(beforeCounts.checked).toBe(3);

    state = groceryReducer(state, { type: 'TOGGLE_ITEM', id: 'avocados' });
    expect(selectSummaryCounts(state).checked).toBe(4);

    state = groceryReducer(state, { type: 'SET_SHOW_CHECKED', value: false });
    const visible = selectVisibleItems(state);
    expect(visible.every((item) => !item.checked)).toBe(true);
    expect(visible).toHaveLength(14);
  });

  it('adds a trimmed grocery item and ignores whitespace-only input', () => {
    const initial = createInitialGroceryState();
    const unchanged = groceryReducer(initial, { type: 'ADD_ITEM', name: '   ' });
    expect(unchanged.items).toHaveLength(18);

    const added = groceryReducer(initial, {
      type: 'ADD_ITEM',
      name: '  Sourdough Baguette  ',
      category: 'Bakery',
    });
    expect(added.items).toHaveLength(19);
    expect(added.items[0].name).toBe('Sourdough Baguette');
    expect(added.items[0].category).toBe('Bakery');
    expect(added.items[0].inShortList).toBe(true);
  });

  it('updates item notes and resets all demo state cleanly', () => {
    let state = createInitialGroceryState();
    state = groceryReducer(state, {
      type: 'UPDATE_ITEM_NOTES',
      id: 'avocados',
      notes: 'Organic preferred',
    });
    state = groceryReducer(state, { type: 'SET_SHORT_LIST_MODE', value: true });

    expect(state.items.find((i) => i.id === 'avocados')?.notes).toBe('Organic preferred');

    const reset = groceryReducer(state, { type: 'RESET_DEMO_DATA' });
    expect(reset.settings.shortListMode).toBe(false);
    expect(reset.items.find((i) => i.id === 'avocados')?.notes).toContain('Pick two ripe');
  });

  it('caps Short List mode at 4 items even after multiple items are added', () => {
    let state = groceryReducer(createInitialGroceryState(), {
      type: 'SET_SHORT_LIST_MODE',
      value: true,
    });
    state = groceryReducer(state, { type: 'ADD_ITEM', name: 'Basil' });
    state = groceryReducer(state, { type: 'ADD_ITEM', name: 'Cilantro' });
    state = groceryReducer(state, { type: 'ADD_ITEM', name: 'Mint' });

    const visible = selectVisibleItems(state);
    expect(visible).toHaveLength(4);
    expect(visible[0].name).toBe('Mint');
    expect(selectSummaryCounts(state).total).toBe(4);
  });
});
