// FlashList v2 checks isNewArch() at module load via global.nativeFabricUIManager.
if (!global.nativeFabricUIManager) {
  global.nativeFabricUIManager = {};
}

// Keep the real @shopify/flash-list v2 RecyclerView component (the package's
// bundled jestSetup.js in 2.0.2 overwrites FlashList with undefined), and only
// stub layout measurement so virtualized rows render deterministically in Jest.
jest.mock('@shopify/flash-list/dist/recyclerview/utils/measureLayout', () => {
  const actual = jest.requireActual('@shopify/flash-list/dist/recyclerview/utils/measureLayout');
  return {
    ...actual,
    measureParentSize: jest.fn(() => ({ x: 0, y: 0, width: 400, height: 900 })),
    measureFirstChildLayout: jest.fn(() => ({ x: 0, y: 0, width: 400, height: 900 })),
    measureItemLayout: jest.fn(() => ({ x: 0, y: 0, width: 400, height: 60 })),
  };
});
