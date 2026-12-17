import {
  createInitialGroceryState,
  DEFAULT_FOCUS_RESTORE,
  DEFAULT_KEYBOARD_FOCUS_WRAPPERS,
  DEFAULT_LIST_ENGINE,
  DEFAULT_NON_FOCUSABLE_HEADER,
  groceryReducer,
  selectFlattenedGroceryRows,
  selectGroupedSections,
  selectSummaryCounts,
  selectVisibleItems,
} from '../src/state/groceryReducer';

describe('groceryReducer', () => {
  it('initializes with 18 demo grocery items, FlashList default, and multi-page grouped mode', () => {
    const state = createInitialGroceryState();
    expect(state.items).toHaveLength(18);
    expect(state.settings.shortListMode).toBe(false);
    expect(state.settings.groupByAisle).toBe(true);
    expect(state.settings.showCheckedItems).toBe(true);
    expect(state.settings.listEngine).toBe(DEFAULT_LIST_ENGINE);
    expect(state.settings.listEngine).toBe('flashlist');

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

  it('switches listEngine without mutating other settings and resets back to flashlist on RESET_DEMO_DATA', () => {
    let state = createInitialGroceryState();
    state = groceryReducer(state, { type: 'SET_SHOW_CHECKED', value: false });
    state = groceryReducer(state, { type: 'SET_LIST_ENGINE', engine: 'scrollview' });

    expect(state.settings.listEngine).toBe('scrollview');
    expect(state.settings.showCheckedItems).toBe(false);
    expect(state.settings.groupByAisle).toBe(true);
    expect(state.settings.shortListMode).toBe(false);

    const reset = groceryReducer(state, { type: 'RESET_DEMO_DATA' });
    expect(reset.settings.listEngine).toBe('flashlist');
    expect(reset.settings.showCheckedItems).toBe(true);
  });

  it('starts with keyboard focus wrappers on, switches them off alone, and resets them back on', () => {
    const initial = createInitialGroceryState();
    expect(initial.settings.keyboardFocusWrappers).toBe(DEFAULT_KEYBOARD_FOCUS_WRAPPERS);
    expect(initial.settings.keyboardFocusWrappers).toBe(true);

    const wrappersOff = groceryReducer(initial, {
      type: 'SET_KEYBOARD_FOCUS_WRAPPERS',
      value: false,
    });
    expect(wrappersOff.settings).toEqual({ ...initial.settings, keyboardFocusWrappers: false });
    expect(wrappersOff.items).toBe(initial.items);

    const reset = groceryReducer(wrappersOff, { type: 'RESET_DEMO_DATA' });
    expect(reset.settings.keyboardFocusWrappers).toBe(true);
  });

  it('starts with nonFocusableHeader on, toggles it alone, and resets it back on', () => {
    const initial = createInitialGroceryState();
    expect(initial.settings.nonFocusableHeader).toBe(DEFAULT_NON_FOCUSABLE_HEADER);
    expect(initial.settings.nonFocusableHeader).toBe(true);

    const headerFocusable = groceryReducer(initial, {
      type: 'SET_NON_FOCUSABLE_HEADER',
      value: false,
    });
    expect(headerFocusable.settings).toEqual({
      ...initial.settings,
      nonFocusableHeader: false,
    });
    expect(headerFocusable.items).toBe(initial.items);

    const reset = groceryReducer(headerFocusable, { type: 'RESET_DEMO_DATA' });
    expect(reset.settings.nonFocusableHeader).toBe(true);
  });

  it('starts with focusRestore on, toggles it alone, and resets it back on', () => {
    const initial = createInitialGroceryState();
    expect(initial.settings.focusRestore).toBe(DEFAULT_FOCUS_RESTORE);
    expect(initial.settings.focusRestore).toBe(true);

    const disabled = groceryReducer(initial, {
      type: 'SET_FOCUS_RESTORE',
      value: false,
    });
    expect(disabled.settings).toEqual({
      ...initial.settings,
      focusRestore: false,
    });
    expect(disabled.items).toBe(initial.items);

    const reset = groceryReducer(disabled, { type: 'RESET_DEMO_DATA' });
    expect(reset.settings.focusRestore).toBe(true);
  });

  it('flattens Full grouped rows into 4 section headers and 18 items with stable keys and section boundaries', () => {
    const state = createInitialGroceryState();
    const rows = selectFlattenedGroceryRows(state);

    expect(rows).toHaveLength(22);

    const headers = rows.filter((row) => row.type === 'section-header');
    const items = rows.filter((row) => row.type === 'item');
    expect(headers).toHaveLength(4);
    expect(items).toHaveLength(18);

    // Keys must be unique and stable
    const keys = rows.map((row) => row.key);
    expect(new Set(keys).size).toBe(22);
    expect(headers.map((h) => h.key)).toEqual([
      'section:Produce',
      'section:Dairy & Eggs',
      'section:Bakery',
      'section:Pantry',
    ]);
    expect(items[0].key).toBe('item:avocados');

    // First section (Produce, 6 items): rows[0] header, rows[1] first, rows[6] last
    expect(rows[0]).toEqual({
      type: 'section-header',
      key: 'section:Produce',
      title: 'Produce',
      count: 6,
    });
    expect(rows[1].type === 'item' && rows[1].isFirstInSection).toBe(true);
    expect(rows[1].type === 'item' && rows[1].isLastInSection).toBe(false);
    expect(rows[2].type === 'item' && rows[2].isFirstInSection).toBe(false);
    expect(rows[2].type === 'item' && rows[2].isLastInSection).toBe(false);
    expect(rows[6].type === 'item' && rows[6].isFirstInSection).toBe(false);
    expect(rows[6].type === 'item' && rows[6].isLastInSection).toBe(true);
  });

  it('flattens Full ungrouped rows into 1 section header and 18 items', () => {
    const state = groceryReducer(createInitialGroceryState(), {
      type: 'SET_GROUP_BY_AISLE',
      value: false,
    });
    const rows = selectFlattenedGroceryRows(state);

    expect(rows).toHaveLength(19);
    expect(rows[0]).toEqual({
      type: 'section-header',
      key: 'section:Shopping List',
      title: 'Shopping List',
      count: 18,
    });
    expect(rows[1].type === 'item' && rows[1].isFirstInSection).toBe(true);
    expect(rows[1].type === 'item' && rows[1].isLastInSection).toBe(false);
    expect(rows[18].type === 'item' && rows[18].isFirstInSection).toBe(false);
    expect(rows[18].type === 'item' && rows[18].isLastInSection).toBe(true);
  });

  it('flattens Short mode into 4 item rows with no section header and returns [] when empty', () => {
    let state = groceryReducer(createInitialGroceryState(), {
      type: 'SET_SHORT_LIST_MODE',
      value: true,
    });
    const shortRows = selectFlattenedGroceryRows(state);

    expect(shortRows).toHaveLength(4);
    expect(shortRows.every((row) => row.type === 'item')).toBe(true);
    expect(shortRows[0].type === 'item' && shortRows[0].isFirstInSection).toBe(true);
    expect(shortRows[0].type === 'item' && shortRows[0].isLastInSection).toBe(false);
    expect(shortRows[3].type === 'item' && shortRows[3].isFirstInSection).toBe(false);
    expect(shortRows[3].type === 'item' && shortRows[3].isLastInSection).toBe(true);

    // Check all items and hide checked items -> empty flattened rows
    for (const item of state.items) {
      if (!item.checked) {
        state = groceryReducer(state, { type: 'TOGGLE_ITEM', id: item.id });
      }
    }
    state = groceryReducer(state, { type: 'SET_SHOW_CHECKED', value: false });
    expect(selectFlattenedGroceryRows(state)).toEqual([]);
  });
});
