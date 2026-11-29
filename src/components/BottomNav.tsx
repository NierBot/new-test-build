import type { ScreenId } from '../types';

interface BottomNavProps {
  activeScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
  lowStockCount: number;
  labels: {
    home: string;
    orders: string;
    ledger: string;
    stock: string;
    more: string;
  };
}

export function BottomNav({
  activeScreen,
  onNavigate,
  lowStockCount,
  labels,
}: BottomNavProps) {
  const isMoreSubscreen =
    activeScreen === 'more' ||
    activeScreen === 'pack-calculator' ||
    activeScreen === 'promos' ||
    activeScreen === 'popularity' ||
    activeScreen === 'stock-history';

  const tabs: Array<{
    id: ScreenId;
    label: string;
    icon: string;
    active: boolean;
    badge?: number;
  }> = [
    { id: 'home', label: labels.home, icon: 'home', active: activeScreen === 'home' },
    { id: 'orders', label: labels.orders, icon: 'receipt_long', active: activeScreen === 'orders' },
    { id: 'ledger', label: labels.ledger, icon: 'monitoring', active: activeScreen === 'ledger' },
    {
      id: 'stock',
      label: labels.stock,
      icon: 'inventory_2',
      active: activeScreen === 'stock',
      badge: lowStockCount,
    },
    { id: 'more', label: labels.more, icon: 'more_horiz', active: isMoreSubscreen },
  ];

  return (
    <nav
      aria-label="Primary navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-light-surface-container-lowest/95 dark:bg-dark-surface-container/95 backdrop-blur-md border-t border-light-outline-variant/80 dark:border-dark-outline-variant px-2 pt-1.5 pb-[max(6px,env(safe-area-inset-bottom))]"
    >
      <ul className="grid grid-cols-5 items-center max-w-md mx-auto">
        {tabs.map((tab) => (
          <li key={tab.id}>
            <button
              type="button"
              onClick={() => onNavigate(tab.id)}
              aria-current={tab.active ? 'page' : undefined}
              className={`relative w-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 py-1 rounded-lg transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-toasted-almond ${
                tab.active
                  ? 'text-espresso dark:text-dark-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-espresso dark:hover:text-dark-primary'
              }`}
            >
              <span
                className={`material-symbols-outlined text-[22px] ${
                  tab.active ? 'material-symbols-filled' : ''
                }`}
              >
                {tab.icon}
              </span>
              {tab.badge !== undefined && tab.badge > 0 && (
                <span
                  aria-label={`${tab.badge} low stock alerts`}
                  className="absolute top-0.5 right-3 inline-flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full bg-light-error dark:bg-dark-error text-light-on-error dark:text-dark-on-error text-[10px] font-semibold tabular-nums"
                >
                  {tab.badge}
                </span>
              )}
              <span className="text-[11px] leading-[14px] font-semibold tracking-[0.25px] whitespace-nowrap">
                {tab.label}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
