import React, { createContext, useContext, useMemo, useReducer } from 'react';
import { GroceryCategory } from '../data/demoGroceries';
import {
  CategoryFilter,
  createInitialGroceryState,
  GroceryListRow,
  groceryReducer,
  GrocerySection,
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
      resetDemoData: () => dispatch({ type: 'RESET_DEMO_DATA' }),
    };
  }, [state]);

  return <GroceryContext.Provider value={value}>{children}</GroceryContext.Provider>;
}

export function useGroceries(): GroceryContextValue {
  const ctx = useContext(GroceryContext);
  if (!ctx) {
    throw new Error('useGroceries must be used within a GroceryProvider');
  }
  return ctx;
}
