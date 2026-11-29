import { useEffect, useMemo, useState } from 'react';
import type {
  AppDataState,
  LanguageCode,
  ManualLedgerEntry,
  Order,
  OrderStages,
  PackFormula,
  PromoBundle,
  ScreenId,
  StockHistoryEntry,
  StockItem,
  ThemeMode,
} from './types';
import { INITIAL_APP_STATE, STORAGE_KEY } from './data/seed';
import { TRANSLATIONS } from './i18n/translations';
import { BottomNav } from './components/BottomNav';
import { DesktopSidebar } from './components/DesktopSidebar';
import { HomeDashboard } from './screens/HomeDashboard';
import { OrdersScreen } from './screens/OrdersScreen';
import { ProfitLedgerScreen } from './screens/ProfitLedgerScreen';
import { StockScreen, type StockFilter } from './screens/StockScreen';
import { MoreHubScreen } from './screens/MoreHubScreen';
import { PackCalculatorScreen } from './screens/PackCalculatorScreen';
import { PromosBundlesScreen } from './screens/PromosBundlesScreen';
import { PopularityScreen } from './screens/PopularityScreen';
import { StockHistoryScreen } from './screens/StockHistoryScreen';
import {
  nativeExportBackup,
  syncNativeStatusBar,
  triggerHaptic,
} from './utils/nativeBridge';
import {
  AddPackIngredientModal,
  LowStockNotificationsModal,
  ManualLedgerModal,
  ModifyStockModal,
  NewOrderModal,
  NewStockItemModal,
  PackFormModal,
  PromoFormModal,
} from './components/Modals';

function loadInitialState(): AppDataState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_APP_STATE;
    const parsed = JSON.parse(raw) as Partial<AppDataState>;
    if (!parsed || !Array.isArray(parsed.stockItems) || !Array.isArray(parsed.orders)) {
      return INITIAL_APP_STATE;
    }
    return {
      stockItems: parsed.stockItems,
      packs: parsed.packs || INITIAL_APP_STATE.packs,
      promos: parsed.promos || INITIAL_APP_STATE.promos,
      orders: parsed.orders,
      ledgerEntries: parsed.ledgerEntries || INITIAL_APP_STATE.ledgerEntries,
      stockHistory: parsed.stockHistory || INITIAL_APP_STATE.stockHistory,
      settings: parsed.settings || INITIAL_APP_STATE.settings,
    };
  } catch {
    return INITIAL_APP_STATE;
  }
}

export default function App() {
  const [state, setState] = useState<AppDataState>(() => loadInitialState());
  const [activeScreen, setActiveScreen] = useState<ScreenId>('home');
  const [stockFilter, setStockFilter] = useState<StockFilter>('all');
  const [highlightedOrderId, setHighlightedOrderId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Modal states
  const [newOrderPrefill, setNewOrderPrefill] = useState<{
    open: boolean;
    packId?: string;
    packQty?: number;
  }>({ open: false });
  const [showManualLedgerModal, setShowManualLedgerModal] = useState(false);
  const [modifyStockModal, setModifyStockModal] = useState<{
    open: boolean;
    stockItemId?: string;
  }>({ open: false });
  const [showNewStockItemModal, setShowNewStockItemModal] = useState(false);
  const [packModalState, setPackModalState] = useState<{
    open: boolean;
    editingPack: PackFormula | null;
  }>({ open: false, editingPack: null });
  const [addIngredientPack, setAddIngredientPack] = useState<PackFormula | null>(null);
  const [promoModalState, setPromoModalState] = useState<{
    open: boolean;
    editingPromo: PromoBundle | null;
  }>({ open: false, editingPromo: null });
  const [showNotificationsModal, setShowNotificationsModal] = useState(false);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  // Sync theme & RTL language attribute on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.dir = state.settings.language === 'AR' ? 'rtl' : 'ltr';
    root.lang = state.settings.language.toLowerCase();
    void syncNativeStatusBar(state.settings.theme);
  }, [state.settings.theme, state.settings.language]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((cur) => (cur === msg ? null : cur));
    }, 2800);
  };

  const t = TRANSLATIONS[state.settings.language];
  const lowStockItems = useMemo(
    () => state.stockItems.filter((item) => item.quantity < item.minThreshold),
    [state.stockItems]
  );

  // Compute next #W-xxx order number
  const nextOrderNumber = useMemo(() => {
    let maxNum = 101;
    for (const o of state.orders) {
      const m = o.orderNumber.match(/\d+/);
      if (m) {
        const n = parseInt(m[0], 10);
        if (n > maxNum) maxNum = n;
      }
    }
    return `#W-${maxNum + 1}`;
  }, [state.orders]);

  // Apply stock deduction or restoration for an order
  const applyOrderStockDelta = (
    order: Order,
    direction: 'deduct' | 'restore',
    currentStock: StockItem[],
    packs: PackFormula[],
    promos: PromoBundle[]
  ): { nextStock: StockItem[]; historyEntries: StockHistoryEntry[] } => {
    const packMap = new Map(packs.map((p) => [p.id, p]));
    const promoMap = new Map(promos.map((p) => [p.id, p]));
    const deltaMap = new Map<string, number>();

    const sign = direction === 'deduct' ? -1 : 1;

    for (const line of order.items) {
      if (line.type === 'pack') {
        const pack = packMap.get(line.refId);
        if (!pack) continue;
        for (const ing of pack.ingredients) {
          deltaMap.set(
            ing.stockItemId,
            (deltaMap.get(ing.stockItemId) || 0) + sign * ing.amountPerPack * line.quantity
          );
        }
      } else if (line.type === 'promo') {
        const promo = promoMap.get(line.refId);
        if (!promo) continue;
        for (const pi of promo.items) {
          const pack = packMap.get(pi.packId);
          if (!pack) continue;
          for (const ing of pack.ingredients) {
            deltaMap.set(
              ing.stockItemId,
              (deltaMap.get(ing.stockItemId) || 0) +
                sign * ing.amountPerPack * pi.quantity * line.quantity
            );
          }
        }
        if (promo.extraPackagingStockId && promo.extraPackagingQty) {
          deltaMap.set(
            promo.extraPackagingStockId,
            (deltaMap.get(promo.extraPackagingStockId) || 0) +
              sign * promo.extraPackagingQty * line.quantity
          );
        }
      }
    }

    const nowIso = new Date().toISOString();
    const historyEntries: StockHistoryEntry[] = [];
    const nextStock = currentStock.map((item) => {
      const delta = deltaMap.get(item.id);
      if (!delta) return item;
      const newQty = Math.max(0, item.quantity + delta);
      historyEntries.push({
        id: `hist-${Date.now()}-${item.id}`,
        stockItemId: item.id,
        stockItemName: item.name,
        unit: item.unit,
        delta,
        reason:
          direction === 'deduct'
            ? `Order ${order.orderNumber} deduction (${order.customerName})`
            : `Order ${order.orderNumber} stock restoration`,
        type: direction === 'deduct' ? 'deduction' : 'restore',
        createdAt: nowIso,
        displayTime: 'Just now',
      });
      return { ...item, quantity: newQty };
    });

    return { nextStock, historyEntries };
  };

  const handleToggleOrderStage = (orderId: string, stage: keyof OrderStages) => {
    void triggerHaptic('light');
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.id === orderId
          ? { ...o, stages: { ...o.stages, [stage]: !o.stages[stage] } }
          : o
      ),
    }));
  };

  const handleToggleOrderStockDeduction = (orderId: string) => {
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) return;
    void triggerHaptic('medium');
    const direction = order.stockDeducted ? 'restore' : 'deduct';

    setState((prev) => {
      const { nextStock, historyEntries } = applyOrderStockDelta(
        order,
        direction,
        prev.stockItems,
        prev.packs,
        prev.promos
      );
      return {
        ...prev,
        stockItems: nextStock,
        stockHistory: [...historyEntries, ...prev.stockHistory],
        orders: prev.orders.map((o) =>
          o.id === orderId ? { ...o, stockDeducted: !o.stockDeducted } : o
        ),
      };
    });

    showToast(
      direction === 'deduct'
        ? `Stock deducted for ${order.orderNumber}`
        : `Stock restored from ${order.orderNumber}`
    );
  };

  const handleCreateOrder = (
    draft: Omit<Order, 'id' | 'createdAt' | 'displayTime'>,
    deductNow: boolean
  ) => {
    const newOrder: Order = {
      ...draft,
      id: `ord-${Date.now()}`,
      createdAt: '2026-11-29T15:00:00Z',
      displayTime: 'Today, Just now',
      stockDeducted: deductNow,
    };

    setState((prev) => {
      let nextStock = prev.stockItems;
      let nextHistory = prev.stockHistory;

      if (deductNow) {
        const res = applyOrderStockDelta(
          newOrder,
          'deduct',
          prev.stockItems,
          prev.packs,
          prev.promos
        );
        nextStock = res.nextStock;
        nextHistory = [...res.historyEntries, ...prev.stockHistory];
      }

      return {
        ...prev,
        stockItems: nextStock,
        stockHistory: nextHistory,
        orders: [newOrder, ...prev.orders],
      };
    });

    setActiveScreen('orders');
    setHighlightedOrderId(newOrder.id);
    showToast(`Created order ${newOrder.orderNumber}`);
  };

  const handleAddManualLedgerEntry = (
    draft: Omit<ManualLedgerEntry, 'id' | 'createdAt' | 'displayTime'>
  ) => {
    const entry: ManualLedgerEntry = {
      ...draft,
      id: `led-${Date.now()}`,
      createdAt: '2026-11-29T15:00:00Z',
      displayTime: 'Today, Just now',
    };
    setState((prev) => ({
      ...prev,
      ledgerEntries: [entry, ...prev.ledgerEntries],
    }));
    showToast(`Added ${entry.type}: ${entry.title}`);
  };

  const handleDeleteManualLedgerEntry = (id: string) => {
    setState((prev) => ({
      ...prev,
      ledgerEntries: prev.ledgerEntries.filter((e) => e.id !== id),
    }));
    showToast('Ledger entry removed');
  };

  const handleModifyStock = (
    stockItemId: string,
    mode: 'add' | 'subtract' | 'set',
    amount: number,
    reason: string
  ) => {
    setState((prev) => {
      const target = prev.stockItems.find((s) => s.id === stockItemId);
      if (!target) return prev;
      let nextQty = target.quantity;
      if (mode === 'add') nextQty = target.quantity + amount;
      if (mode === 'subtract') nextQty = Math.max(0, target.quantity - amount);
      if (mode === 'set') nextQty = Math.max(0, amount);
      const delta = nextQty - target.quantity;

      const hist: StockHistoryEntry = {
        id: `hist-${Date.now()}`,
        stockItemId: target.id,
        stockItemName: target.name,
        unit: target.unit,
        delta,
        reason,
        type: delta >= 0 ? 'restock' : 'adjustment',
        createdAt: new Date().toISOString(),
        displayTime: 'Just now',
      };

      return {
        ...prev,
        stockItems: prev.stockItems.map((s) =>
          s.id === stockItemId ? { ...s, quantity: nextQty } : s
        ),
        stockHistory: [hist, ...prev.stockHistory],
      };
    });
    showToast('Stock quantity updated');
  };

  const handleCreateStockItem = (draft: Omit<StockItem, 'id'>) => {
    const newItem: StockItem = { ...draft, id: `stk-${Date.now()}` };
    const hist: StockHistoryEntry = {
      id: `hist-${Date.now()}`,
      stockItemId: newItem.id,
      stockItemName: newItem.name,
      unit: newItem.unit,
      delta: newItem.quantity,
      reason: 'Initial component registration',
      type: 'restock',
      createdAt: new Date().toISOString(),
      displayTime: 'Just now',
    };
    setState((prev) => ({
      ...prev,
      stockItems: [newItem, ...prev.stockItems],
      stockHistory: [hist, ...prev.stockHistory],
    }));
    showToast(`Registered ${newItem.name}`);
  };

  const handleSavePack = (pack: PackFormula) => {
    setState((prev) => {
      const exists = prev.packs.some((p) => p.id === pack.id);
      return {
        ...prev,
        packs: exists
          ? prev.packs.map((p) => (p.id === pack.id ? pack : p))
          : [...prev.packs, pack],
      };
    });
    showToast(`Saved ${pack.name}`);
  };

  const handleDeletePack = (packId: string) => {
    setState((prev) => ({
      ...prev,
      packs: prev.packs.filter((p) => p.id !== packId),
    }));
    showToast('Pack formula deleted');
  };

  const handleAddPackIngredient = (
    packId: string,
    stockItemId: string,
    amountPerPack: number
  ) => {
    setState((prev) => ({
      ...prev,
      packs: prev.packs.map((p) => {
        if (p.id !== packId) return p;
        const exists = p.ingredients.some((i) => i.stockItemId === stockItemId);
        return {
          ...p,
          ingredients: exists
            ? p.ingredients.map((i) =>
                i.stockItemId === stockItemId ? { ...i, amountPerPack } : i
              )
            : [...p.ingredients, { stockItemId, amountPerPack }],
        };
      }),
    }));
    showToast('Ingredient updated in formula');
  };

  const handleSavePromo = (promo: PromoBundle) => {
    setState((prev) => {
      const exists = prev.promos.some((pr) => pr.id === promo.id);
      return {
        ...prev,
        promos: exists
          ? prev.promos.map((pr) => (pr.id === promo.id ? promo : pr))
          : [...prev.promos, promo],
      };
    });
    showToast(`Saved ${promo.name}`);
  };

  const handleDeletePromo = (promoId: string) => {
    setState((prev) => ({
      ...prev,
      promos: prev.promos.filter((pr) => pr.id !== promoId),
    }));
    showToast('Promo bundle deleted');
  };

  const handleExportJson = () => {
    const filename = `wardas-granola-backup-${new Date().toISOString().slice(0, 10)}.json`;
    void nativeExportBackup(filename, JSON.stringify(state, null, 2));
    showToast('JSON backup ready');
  };

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as AppDataState;
      if (!parsed.stockItems || !parsed.orders || !parsed.packs) {
        showToast('Invalid backup JSON file');
        return;
      }
      setState(parsed);
      showToast('Backup restored successfully');
    } catch {
      showToast('Could not read JSON backup file');
    }
  };

  const handleResetDemo = () => {
    setState(INITIAL_APP_STATE);
    localStorage.removeItem(STORAGE_KEY);
    showToast('Sample kitchen data restored');
  };

  return (
    <div className="min-h-screen bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface flex">
      {/* Desktop Left Sidebar */}
      <DesktopSidebar
        activeScreen={activeScreen}
        onNavigate={(screen) => {
          setHighlightedOrderId(null);
          setActiveScreen(screen);
        }}
        onOpenNewOrder={() => setNewOrderPrefill({ open: true })}
        lowStockCount={lowStockItems.length}
        labels={{
          brandShort: t.brandShort,
          brandFull: t.brandFull,
          home: t.navHome,
          orders: t.navOrders,
          ledger: t.navLedger,
          stock: t.navStock,
          more: t.navMore,
          packsCalculator: t.packsCalculator,
          promosBundles: t.promosBundles,
          popularity: t.popularity,
          stockHistory: t.stockHistory,
          newOrder: t.newOrder,
          kitchenOffers: t.kitchenOffers,
        }}
      />

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <main className="w-full max-w-6xl mx-auto px-4 md:px-8 pt-0 md:pt-6 pb-24 md:pb-10">
          {activeScreen === 'home' && (
            <HomeDashboard
              orders={state.orders}
              stockItems={state.stockItems}
              onNavigate={(screen) => setActiveScreen(screen)}
              onOpenNewOrder={() => setNewOrderPrefill({ open: true })}
              onOpenLowStockAlerts={() => setShowNotificationsModal(true)}
              onOpenStockFilterLow={() => {
                setStockFilter('low');
                setActiveScreen('stock');
              }}
              onSelectOrder={(orderId) => {
                setHighlightedOrderId(orderId);
                setActiveScreen('orders');
              }}
              t={t}
            />
          )}

          {activeScreen === 'orders' && (
            <OrdersScreen
              orders={state.orders}
              language={state.settings.language}
              highlightedOrderId={highlightedOrderId}
              onOpenNewOrder={() => setNewOrderPrefill({ open: true })}
              onToggleStage={handleToggleOrderStage}
              onToggleStockDeduction={handleToggleOrderStockDeduction}
              onShowToast={showToast}
              t={t}
            />
          )}

          {activeScreen === 'ledger' && (
            <ProfitLedgerScreen
              orders={state.orders}
              ledgerEntries={state.ledgerEntries}
              onOpenAddEntry={() => setShowManualLedgerModal(true)}
              onDeleteManualEntry={handleDeleteManualLedgerEntry}
              t={t}
            />
          )}

          {activeScreen === 'stock' && (
            <StockScreen
              stockItems={state.stockItems}
              activeFilter={stockFilter}
              onFilterChange={setStockFilter}
              onOpenNewItem={() => setShowNewStockItemModal(true)}
              onOpenModifyStock={(stockItemId) =>
                setModifyStockModal({ open: true, stockItemId })
              }
              t={t}
            />
          )}

          {activeScreen === 'more' && (
            <MoreHubScreen
              language={state.settings.language}
              theme={state.settings.theme}
              onNavigate={(screen) => setActiveScreen(screen)}
              onChangeLanguage={(language: LanguageCode) =>
                setState((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, language },
                }))
              }
              onChangeTheme={(theme: ThemeMode) =>
                setState((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, theme },
                }))
              }
              onExportJson={handleExportJson}
              onImportJson={handleImportJson}
              onResetDemo={handleResetDemo}
              t={t}
            />
          )}

          {activeScreen === 'pack-calculator' && (
            <PackCalculatorScreen
              packs={state.packs}
              stockItems={state.stockItems}
              onBack={() => setActiveScreen('more')}
              onUpdatePack={handleSavePack}
              onDeletePack={handleDeletePack}
              onOpenNewPack={() =>
                setPackModalState({ open: true, editingPack: null })
              }
              onOpenEditPack={(pack) =>
                setPackModalState({ open: true, editingPack: pack })
              }
              onOpenAddIngredient={(pack) => setAddIngredientPack(pack)}
              onAddPackToOrder={(packId, qty) =>
                setNewOrderPrefill({ open: true, packId, packQty: qty })
              }
              onShowToast={showToast}
              t={t}
            />
          )}

          {activeScreen === 'promos' && (
            <PromosBundlesScreen
              promos={state.promos}
              packs={state.packs}
              stockItems={state.stockItems}
              language={state.settings.language}
              onBack={() => setActiveScreen('more')}
              onOpenNewPromo={() =>
                setPromoModalState({ open: true, editingPromo: null })
              }
              onOpenEditPromo={(promo) =>
                setPromoModalState({ open: true, editingPromo: promo })
              }
              onDeletePromo={handleDeletePromo}
              onShowToast={showToast}
              t={t}
            />
          )}

          {activeScreen === 'popularity' && (
            <PopularityScreen
              orders={state.orders}
              packs={state.packs}
              promos={state.promos}
              onBack={() => setActiveScreen('more')}
              t={t}
            />
          )}

          {activeScreen === 'stock-history' && (
            <StockHistoryScreen
              history={state.stockHistory}
              onBack={() => setActiveScreen('more')}
              t={t}
            />
          )}
        </main>
      </div>

      {/* Mobile Fixed 5-Tab Bottom Bar */}
      <BottomNav
        activeScreen={activeScreen}
        onNavigate={(screen) => {
          setHighlightedOrderId(null);
          setActiveScreen(screen);
        }}
        lowStockCount={lowStockItems.length}
        labels={{
          home: t.navHome,
          orders: t.navOrders,
          ledger: t.navLedger,
          stock: t.navStock,
          more: t.navMore,
        }}
      />

      {/* Interactive Modals */}
      {newOrderPrefill.open && (
        <NewOrderModal
          packs={state.packs}
          promos={state.promos}
          stockItems={state.stockItems}
          nextOrderNumber={nextOrderNumber}
          initialPackId={newOrderPrefill.packId}
          initialPackQty={newOrderPrefill.packQty}
          onClose={() => setNewOrderPrefill({ open: false })}
          onCreateOrder={handleCreateOrder}
        />
      )}

      {showManualLedgerModal && (
        <ManualLedgerModal
          onClose={() => setShowManualLedgerModal(false)}
          onAddEntry={handleAddManualLedgerEntry}
        />
      )}

      {modifyStockModal.open && (
        <ModifyStockModal
          stockItems={state.stockItems}
          initialStockId={modifyStockModal.stockItemId}
          onClose={() => setModifyStockModal({ open: false })}
          onModifyStock={handleModifyStock}
        />
      )}

      {showNewStockItemModal && (
        <NewStockItemModal
          onClose={() => setShowNewStockItemModal(false)}
          onCreateStockItem={handleCreateStockItem}
        />
      )}

      {packModalState.open && (
        <PackFormModal
          editingPack={packModalState.editingPack}
          stockItems={state.stockItems}
          onClose={() => setPackModalState({ open: false, editingPack: null })}
          onSavePack={handleSavePack}
        />
      )}

      {addIngredientPack && (
        <AddPackIngredientModal
          pack={addIngredientPack}
          stockItems={state.stockItems}
          onClose={() => setAddIngredientPack(null)}
          onAddIngredient={handleAddPackIngredient}
        />
      )}

      {promoModalState.open && (
        <PromoFormModal
          editingPromo={promoModalState.editingPromo}
          packs={state.packs}
          onClose={() => setPromoModalState({ open: false, editingPromo: null })}
          onSavePromo={handleSavePromo}
        />
      )}

      {showNotificationsModal && (
        <LowStockNotificationsModal
          lowStockItems={lowStockItems}
          onClose={() => setShowNotificationsModal(false)}
          onQuickRestock={(stockItemId) => {
            setShowNotificationsModal(false);
            setModifyStockModal({ open: true, stockItemId });
          }}
        />
      )}

      {/* Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-espresso dark:bg-dark-primary text-white dark:text-dark-on-primary text-[13px] font-semibold shadow-lg whitespace-nowrap"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
