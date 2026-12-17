import {
  GROCERY_CATEGORIES,
  GroceryCategory,
  GroceryItem,
  INITIAL_GROCERY_ITEMS,
} from '../data/demoGroceries';

export type CategoryFilter = 'All' | GroceryCategory;

export type ListEngine = 'flashlist' | 'scrollview';

export const DEFAULT_LIST_ENGINE: ListEngine = 'flashlist';

export const DEFAULT_KEYBOARD_FOCUS_WRAPPERS = true;

export const DEFAULT_NON_FOCUSABLE_HEADER = true;

export const DEFAULT_FOCUS_RESTORE = true;

export interface GrocerySettings {
  showCheckedItems: boolean;
  groupByAisle: boolean;
  /** When true, only 4 items render so the list fits on one screen ("Page 1 of 1"). */
  shortListMode: boolean;
  listEngine: ListEngine;
  keyboardFocusWrappers: boolean;
  /** When true, hides native nav header and marks custom header non-focusable so VoiceOver lands directly inside the vertical list. */
  nonFocusableHeader: boolean;
  /** When true, runs the 200ms focus-restore placeholder + sendAccessibilityEvent('focus') flow on screen focus. */
  focusRestore: boolean;
}

export interface GroceryState {
  items: GroceryItem[];
  selectedCategory: CategoryFilter;
  settings: GrocerySettings;
}

export type GroceryAction =
  | { type: 'TOGGLE_ITEM'; id: string }
  | { type: 'ADD_ITEM'; name: string; quantity?: string; category?: GroceryCategory }
  | { type: 'UPDATE_ITEM_NOTES'; id: string; notes: string }
  | { type: 'SET_CATEGORY'; category: CategoryFilter }
  | { type: 'SET_SHOW_CHECKED'; value: boolean }
  | { type: 'SET_GROUP_BY_AISLE'; value: boolean }
  | { type: 'SET_SHORT_LIST_MODE'; value: boolean }
  | { type: 'SET_LIST_ENGINE'; engine: ListEngine }
  | { type: 'SET_KEYBOARD_FOCUS_WRAPPERS'; value: boolean }
  | { type: 'SET_NON_FOCUSABLE_HEADER'; value: boolean }
  | { type: 'SET_FOCUS_RESTORE'; value: boolean }
  | { type: 'RESET_DEMO_DATA' };

export const INITIAL_SETTINGS: GrocerySettings = {
  showCheckedItems: true,
  groupByAisle: true,
  shortListMode: false,
  listEngine: DEFAULT_LIST_ENGINE,
  keyboardFocusWrappers: DEFAULT_KEYBOARD_FOCUS_WRAPPERS,
  nonFocusableHeader: DEFAULT_NON_FOCUSABLE_HEADER,
  focusRestore: DEFAULT_FOCUS_RESTORE,
};

export function createInitialGroceryState(): GroceryState {
  return {
    items: INITIAL_GROCERY_ITEMS.map((item) => ({ ...item })),
    selectedCategory: 'All',
    settings: { ...INITIAL_SETTINGS },
  };
}

const DEFAULT_AISLE_BY_CATEGORY: Record<GroceryCategory, string> = {
  Produce: 'Aisle 1 · Fresh Produce',
  'Dairy & Eggs': 'Aisle 3 · Chilled Dairy',
  Bakery: 'Aisle 2 · Bakery',
  Pantry: 'Aisle 7 · Pantry Staples',
};

export function groceryReducer(state: GroceryState, action: GroceryAction): GroceryState {
  switch (action.type) {
    case 'TOGGLE_ITEM':
      return {
        ...state,
        items: state.items.map((item) =>
          item.id === action.id ? { ...item, checked: !item.checked } : item
        ),
      };

    case 'ADD_ITEM': {
      const trimmedName = action.name.trim();
      if (!trimmedName) {
        return state;
      }
      const category: GroceryCategory =
        action.category ??
        (state.selectedCategory === 'All' ? 'Produce' : state.selectedCategory);
      const quantity = action.quantity?.trim() || '1 pc';
      const newItem: GroceryItem = {
        id: `custom-${Date.now()}-${state.items.length}`,
        name: trimmedName,
        quantity,
        category,
        aisle: DEFAULT_AISLE_BY_CATEGORY[category],
        notes: 'Added during demo session.',
        checked: false,
        inShortList: true,
      };
      return {
        ...state,
        items: [newItem, ...state.items],
      };
    }

    case 'UPDATE_ITEM_NOTES':
      return {
        ...state,
        items: state.items.map((item) =>
          item.id === action.id ? { ...item, notes: action.notes } : item
        ),
      };

    case 'SET_CATEGORY':
      return {
        ...state,
        selectedCategory: action.category,
      };

    case 'SET_SHOW_CHECKED':
      return {
        ...state,
        settings: { ...state.settings, showCheckedItems: action.value },
      };

    case 'SET_GROUP_BY_AISLE':
      return {
        ...state,
        settings: { ...state.settings, groupByAisle: action.value },
      };

    case 'SET_SHORT_LIST_MODE':
      return {
        ...state,
        selectedCategory: action.value ? 'All' : state.selectedCategory,
        settings: { ...state.settings, shortListMode: action.value },
      };

    case 'SET_LIST_ENGINE':
      return {
        ...state,
        settings: { ...state.settings, listEngine: action.engine },
      };

    case 'SET_KEYBOARD_FOCUS_WRAPPERS':
      return {
        ...state,
        settings: { ...state.settings, keyboardFocusWrappers: action.value },
      };

    case 'SET_NON_FOCUSABLE_HEADER':
      return {
        ...state,
        settings: { ...state.settings, nonFocusableHeader: action.value },
      };

    case 'SET_FOCUS_RESTORE':
      return {
        ...state,
        settings: { ...state.settings, focusRestore: action.value },
      };

    case 'RESET_DEMO_DATA':
      return createInitialGroceryState();
  }
}

export const SHORT_LIST_LIMIT = 4;

function selectScopedItems(state: GroceryState): GroceryItem[] {
  if (!state.settings.shortListMode) {
    return state.items;
  }
  return state.items.filter((item) => item.inShortList).slice(0, SHORT_LIST_LIMIT);
}

export function selectVisibleItems(state: GroceryState): GroceryItem[] {
  return selectScopedItems(state).filter((item) => {
    if (!state.settings.showCheckedItems && item.checked) {
      return false;
    }
    if (state.selectedCategory !== 'All' && item.category !== state.selectedCategory) {
      return false;
    }
    return true;
  });
}

export interface GrocerySection {
  title: string;
  items: GroceryItem[];
}

export type GroceryListRow =
  | {
      type: 'section-header';
      key: string;
      title: string;
      count: number;
    }
  | {
      type: 'item';
      key: string;
      item: GroceryItem;
      isFirstInSection: boolean;
      isLastInSection: boolean;
    };

export function selectGroupedSections(state: GroceryState): GrocerySection[] {
  const visible = selectVisibleItems(state);
  if (visible.length === 0) {
    return [];
  }

  if (state.settings.shortListMode || !state.settings.groupByAisle) {
    return [
      {
        title: state.settings.shortListMode ? 'Short List' : 'Shopping List',
        items: visible,
      },
    ];
  }

  return GROCERY_CATEGORIES.map((category) => ({
    title: category,
    items: visible.filter((item) => item.category === category),
  })).filter((section) => section.items.length > 0);
}

export function selectFlattenedGroceryRows(state: GroceryState): GroceryListRow[] {
  const sections = selectGroupedSections(state);
  const rows: GroceryListRow[] = [];

  for (const section of sections) {
    if (!state.settings.shortListMode) {
      rows.push({
        type: 'section-header',
        key: `section:${section.title}`,
        title: section.title,
        count: section.items.length,
      });
    }

    section.items.forEach((item, index) => {
      rows.push({
        type: 'item',
        key: `item:${item.id}`,
        item,
        isFirstInSection: index === 0,
        isLastInSection: index === section.items.length - 1,
      });
    });
  }

  return rows;
}

export function selectSummaryCounts(state: GroceryState): {
  total: number;
  remaining: number;
  checked: number;
} {
  const scope = selectScopedItems(state);
  const checked = scope.filter((item) => item.checked).length;
  return {
    total: scope.length,
    checked,
    remaining: scope.length - checked,
  };
}
