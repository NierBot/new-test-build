import { useRef } from 'react';
import type { LanguageCode, ScreenId, ThemeMode } from '../types';

interface MoreHubScreenProps {
  language: LanguageCode;
  theme: ThemeMode;
  onNavigate: (screen: ScreenId) => void;
  onChangeLanguage: (lang: LanguageCode) => void;
  onChangeTheme: (theme: ThemeMode) => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onResetDemo: () => void;
  t: Record<string, string>;
}

export function MoreHubScreen({
  language,
  theme,
  onNavigate,
  onChangeLanguage,
  onChangeTheme,
  onExportJson,
  onImportJson,
  onResetDemo,
  t,
}: MoreHubScreenProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const navCards: Array<{
    screen: ScreenId;
    title: string;
    subtitle: string;
    icon: string;
    iconColor?: string;
  }> = [
    {
      screen: 'pack-calculator',
      title: t.packsCalculator,
      subtitle: t.packsCalculatorSub,
      icon: 'calculate',
      iconColor: 'text-espresso dark:text-dark-primary',
    },
    {
      screen: 'promos',
      title: t.promosBundles,
      subtitle: t.promosBundlesSub,
      icon: 'redeem',
      iconColor: 'text-roasted-cocoa dark:text-dark-secondary',
    },
    {
      screen: 'popularity',
      title: t.popularity,
      subtitle: t.popularitySub,
      icon: 'star',
      iconColor: 'text-espresso dark:text-dark-primary',
    },
    {
      screen: 'stock-history',
      title: t.stockHistory,
      subtitle: t.stockHistorySub,
      icon: 'history',
      iconColor: 'text-espresso dark:text-dark-primary',
    },
  ];

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      {/* Header */}
      <header className="pt-4 md:pt-2 pb-1 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[24px] text-espresso dark:text-dark-primary">
            apps
          </span>
          <h1 className="font-headline text-[26px] leading-[32px] font-semibold tracking-[-0.25px] text-espresso dark:text-dark-on-surface">
            {t.moreTitle}
          </h1>
        </div>
        <span className="text-[11px] font-semibold px-3 py-1 rounded-full bg-oat-cream/70 dark:bg-dark-surface-container-high text-espresso dark:text-dark-primary whitespace-nowrap">
          {t.localSync}
        </span>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6 items-start">
        {/* Secondary Navigation Areas */}
        <section aria-label="Production and tools" className="flex flex-col gap-2.5">
          <h2 className="font-title text-[16px] leading-[22px] font-semibold text-light-on-surface dark:text-dark-on-surface">
            {t.kitchenOffers}
          </h2>

          <div className="flex flex-col gap-2">
            {navCards.map((card) => (
              <button
                key={card.screen}
                type="button"
                onClick={() => onNavigate(card.screen)}
                className="w-full text-start rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant p-3.5 flex items-center justify-between gap-3 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-xl bg-oat-cream/70 dark:bg-dark-surface-container-high flex items-center justify-center shrink-0">
                    <span className={`material-symbols-outlined text-[20px] ${card.iconColor}`}>
                      {card.icon}
                    </span>
                  </span>
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                      {card.title}
                    </p>
                    <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                      {card.subtitle}
                    </p>
                  </div>
                </div>
                <span className="material-symbols-outlined text-[20px] text-light-outline dark:text-dark-outline shrink-0">
                  chevron_right
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Language, Theme & Data Backup */}
        <section aria-label="Settings and backup" className="flex flex-col gap-2.5">
          <h2 className="font-title text-[16px] leading-[22px] font-semibold text-light-on-surface dark:text-dark-on-surface">
            {t.settingsBackup}
          </h2>

          <div className="rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant p-4 flex flex-col gap-4">
            {/* Language Switcher */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-[14px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                {t.language}
              </span>
              <div className="flex items-center gap-1" role="group" aria-label="Language selection">
                {(['EN', 'FR', 'AR'] as LanguageCode[]).map((code) => {
                  const active = language === code;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => onChangeLanguage(code)}
                      className={`min-h-[34px] px-3 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                        active
                          ? 'bg-light-primary-container dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                          : 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-oat-cream/60 dark:hover:bg-dark-surface-bright'
                      }`}
                    >
                      {code}
                    </button>
                  );
                })}
              </div>
            </div>

            <hr className="border-light-outline-variant/50 dark:border-dark-outline-variant" />

            {/* Theme Switcher */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-[14px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                {t.appearance}
              </span>
              <div className="flex items-center gap-1" role="group" aria-label="Theme selection">
                <button
                  type="button"
                  onClick={() => onChangeTheme('light')}
                  className={`min-h-[34px] px-3.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                    theme === 'light'
                      ? 'bg-light-primary-container dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-oat-cream/60 dark:hover:bg-dark-surface-bright'
                  }`}
                >
                  {t.light}
                </button>
                <button
                  type="button"
                  onClick={() => onChangeTheme('dark')}
                  className={`min-h-[34px] px-3.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                    theme === 'dark'
                      ? 'bg-light-primary-container dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-oat-cream/60 dark:hover:bg-dark-surface-bright'
                  }`}
                >
                  {t.dark}
                </button>
              </div>
            </div>

            <hr className="border-light-outline-variant/50 dark:border-dark-outline-variant" />

            {/* JSON Export/Import & Local Snapshot */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[14px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                    {t.jsonBackup}
                  </p>
                  <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {t.jsonBackupSub}
                  </p>
                </div>
                <span className="material-symbols-outlined text-[20px] text-roasted-cocoa dark:text-dark-secondary">
                  cloud_done
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={onExportJson}
                  className="min-h-[38px] px-2.5 py-1.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant/60 dark:border-dark-outline-variant text-[11px] font-semibold text-espresso dark:text-dark-on-surface hover:bg-oat-cream/60 dark:hover:bg-dark-surface-bright transition-colors whitespace-nowrap"
                >
                  {t.exportJson}
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[38px] px-2.5 py-1.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant/60 dark:border-dark-outline-variant text-[11px] font-semibold text-espresso dark:text-dark-on-surface hover:bg-oat-cream/60 dark:hover:bg-dark-surface-bright transition-colors whitespace-nowrap"
                >
                  {t.importJson}
                </button>
                <button
                  type="button"
                  onClick={onResetDemo}
                  className="min-h-[38px] px-2.5 py-1.5 rounded-full bg-light-error-container/50 dark:bg-dark-error-container/60 text-[11px] font-semibold text-light-on-error-container dark:text-dark-on-error-container hover:opacity-90 transition-opacity whitespace-nowrap"
                >
                  {t.resetDemo}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      onImportJson(file);
                      e.target.value = '';
                    }
                  }}
                />
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
