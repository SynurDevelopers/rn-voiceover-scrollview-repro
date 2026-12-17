import React, { createContext, useContext, useMemo, useReducer } from 'react';
import { KeyboardFocusWrappersProvider } from '../components/focusable';
import { GroceryCategory } from '../data/demoGroceries';
import { logKeyboardFocusWrappersSetting } from '../debug/voiceOverLog';
import {
  CategoryFilter,
  createInitialGroceryState,
  GroceryListRow,
  groceryReducer,
  GrocerySection,
  INITIAL_SETTINGS,
  GroceryState,
  ListEngine,
  selectFlattenedGroceryRows,
  selectGroupedSections,
  selectSummaryCounts,
} from './groceryReducer';

interface GroceryContextValue {
  state: GroceryState;
  sections: GrocerySection[];
  flattenedRows: GroceryListRow[];
  counts: { total: number; remaining: number; checked: number };
  toggleItem: (id: string) => void;
  addItem: (name: string, quantity?: string, category?: GroceryCategory) => void;
  updateItemNotes: (id: string, notes: string) => void;
  setCategory: (category: CategoryFilter) => void;
  setShowChecked: (value: boolean) => void;
  setGroupByAisle: (value: boolean) => void;
  setShortListMode: (value: boolean) => void;
  setListEngine: (engine: ListEngine) => void;
  setKeyboardFocusWrappers: (value: boolean) => void;
  setNonFocusableHeader: (value: boolean) => void;
  setFocusRestore: (value: boolean) => void;
  resetDemoData: () => void;
}

const GroceryContext = createContext<GroceryContextValue | null>(null);

export function GroceryProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(groceryReducer, undefined, createInitialGroceryState);

  const value = useMemo<GroceryContextValue>(() => {
    return {
      state,
      sections: selectGroupedSections(state),
      flattenedRows: selectFlattenedGroceryRows(state),
      counts: selectSummaryCounts(state),
      toggleItem: (id) => dispatch({ type: 'TOGGLE_ITEM', id }),
      addItem: (name, quantity, category) =>
        dispatch({ type: 'ADD_ITEM', name, quantity, category }),
      updateItemNotes: (id, notes) => dispatch({ type: 'UPDATE_ITEM_NOTES', id, notes }),
      setCategory: (category) => dispatch({ type: 'SET_CATEGORY', category }),
      setShowChecked: (value) => dispatch({ type: 'SET_SHOW_CHECKED', value }),
      setGroupByAisle: (value) => dispatch({ type: 'SET_GROUP_BY_AISLE', value }),
      setShortListMode: (value) => dispatch({ type: 'SET_SHORT_LIST_MODE', value }),
      setListEngine: (engine) => dispatch({ type: 'SET_LIST_ENGINE', engine }),
      setKeyboardFocusWrappers: (value) => {
        dispatch({ type: 'SET_KEYBOARD_FOCUS_WRAPPERS', value });
        logKeyboardFocusWrappersSetting(value);
      },
      setNonFocusableHeader: (value) =>
        dispatch({ type: 'SET_NON_FOCUSABLE_HEADER', value }),
      setFocusRestore: (value) => dispatch({ type: 'SET_FOCUS_RESTORE', value }),
      resetDemoData: () => {
        dispatch({ type: 'RESET_DEMO_DATA' });
        logKeyboardFocusWrappersSetting(INITIAL_SETTINGS.keyboardFocusWrappers);
      },
    };
  }, [state]);

  return (
    <GroceryContext.Provider value={value}>
      <KeyboardFocusWrappersProvider isEnabled={state.settings.keyboardFocusWrappers}>
        {children}
      </KeyboardFocusWrappersProvider>
    </GroceryContext.Provider>
  );
}

export function useGroceries(): GroceryContextValue {
  const ctx = useContext(GroceryContext);
  if (!ctx) {
    throw new Error('useGroceries must be used within a GroceryProvider');
  }
  return ctx;
}
