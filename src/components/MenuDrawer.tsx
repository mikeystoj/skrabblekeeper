'use client';

import Image from 'next/image';
import { createContext, useCallback, useContext, useState } from 'react';
import {
  ArrowPathIcon,
  ChartBarIcon,
  ChevronRightIcon,
  Cog6ToothIcon,
  DevicePhoneMobileIcon,
  InformationCircleIcon,
  KeyIcon,
  LanguageIcon,
  LockClosedIcon,
  StarIcon,
  SwatchIcon,
  UsersIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { useGame } from '@/context/GameContext';
import { useLanguage } from '@/context/LanguageContext';
import { usePro } from '@/context/ProContext';
import { AboutPage } from './AboutPage';
import { Dialog } from './Dialog';
import { FlagIcon } from './FlagIcon';
import { GameHistoryPage } from './GameHistoryPage';
import { GameSettingsPage } from './GameSettingsPage';
import { InstallPage } from './InstallPage';
import { LanguagePage } from './LanguagePage';
import { NewGamePage } from './NewGamePage';
import { ProPage } from './ProPage';
import { ProSettingsPage } from './ProSettingsPage';
import { ThemePage } from './ThemePage';

export type MenuPage =
  | 'menu' | 'newGame' | 'gameSettings' | 'pro' | 'proSettings' | 'theme' | 'history' | 'language' | 'install' | 'about';

const MenuContext = createContext<(page: MenuPage) => void>(() => {});

/** Opens the slide-over menu, on the list or straight on one of its pages. */
export const useOpenMenu = () => useContext(MenuContext);

export function MenuProvider({ children }: { children: React.ReactNode }) {
  const { t } = useLanguage();
  // Back from the root page closes the menu
  const [root, setRoot] = useState<MenuPage | null>(null);
  const [page, setPage] = useState<MenuPage>('menu');

  const open = useCallback((next: MenuPage) => {
    setRoot(next);
    setPage(next);
  }, []);
  const close = () => setRoot(null);
  const back = () => (page === root || !root ? close() : setPage(root));

  return (
    <MenuContext.Provider value={open}>
      {children}
      {root && (
        <Dialog label={t.app.menu} onClose={close} className="justify-end">
          <div className="flex h-full w-[90%] max-w-md flex-col overflow-hidden bg-paper shadow-xl animate-slide-in">
            {page === 'menu' && <MenuList onOpen={setPage} onClose={close} />}
            {page === 'newGame' && <NewGamePage onBack={back} onDone={close} />}
            {page === 'gameSettings' && <GameSettingsPage onBack={back} />}
            {page === 'pro' && <ProPage onBack={back} />}
            {page === 'proSettings' && <ProSettingsPage onBack={back} />}
            {page === 'theme' && <ThemePage onBack={back} />}
            {page === 'history' && <GameHistoryPage onBack={back} />}
            {page === 'language' && <LanguagePage onBack={back} />}
            {page === 'install' && <InstallPage onBack={back} />}
            {page === 'about' && <AboutPage onBack={back} />}
          </div>
        </Dialog>
      )}
    </MenuContext.Provider>
  );
}

type Icon = React.ComponentType<{ className?: string }>;

function MenuList({ onOpen, onClose }: { onOpen: (page: MenuPage) => void; onClose: () => void }) {
  const { state } = useGame();
  const { isPro } = usePro();
  const { t, language } = useLanguage();
  // Already added to the home screen? The menu only opens on a click, so window is available
  const [isInstalled] = useState(
    () =>
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true
  );

  // Pro pages open the Pro page until Pro is unlocked
  const item = (label: string, Icon: Icon, page: MenuPage, needsPro = false) => {
    const locked = needsPro && !isPro;
    return (
      <button
        type="button"
        onClick={() => onOpen(locked ? 'pro' : page)}
        className="flex min-h-12 w-full items-center gap-4 px-5 text-left font-medium text-primary hover:bg-surface"
      >
        <Icon className="w-5 h-5 flex-shrink-0" />
        <span className="flex-1">{label}</span>
        {page === 'language' && <FlagIcon code={language} />}
        {locked ? (
          <span className="flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-xs font-bold">
            <LockClosedIcon className="w-3 h-3" /> Pro
          </span>
        ) : (
          <ChevronRightIcon className="w-4 h-4 opacity-40" />
        )}
      </button>
    );
  };

  const group = 'border-t border-surface py-1.5';

  return (
    <>
      <div className="flex items-start justify-between p-4">
        <Image src="/SkrabbleKeeperLogo.svg" alt="Skrabble Keeper" width={280} height={130} className="h-16 w-auto" />
        <button type="button" onClick={onClose} aria-label={t.common.close} className="rounded-lg p-2 text-primary hover:bg-surface">
          <XMarkIcon className="w-6 h-6" />
        </button>
      </div>
      <nav className="min-h-0 flex-1 overflow-y-auto">
        {state.gameStarted && (
          <div className={group}>
            {item(t.header.newGame, ArrowPathIcon, 'newGame')}
            {item(t.app.gameSettings, UsersIcon, 'gameSettings')}
          </div>
        )}
        <div className={group}>
          {item(isPro ? t.header.manageLicense : t.header.keeperPro, isPro ? KeyIcon : StarIcon, 'pro')}
          {item(t.header.proSettings, Cog6ToothIcon, 'proSettings', true)}
          {item(t.app.theme, SwatchIcon, 'theme', true)}
          {item(t.header.gameHistory, ChartBarIcon, 'history', true)}
        </div>
        <div className={group}>
          {item(t.app.language, LanguageIcon, 'language')}
          {!isInstalled && item(t.header.addAsApp, DevicePhoneMobileIcon, 'install')}
          {item(t.app.aboutApp, InformationCircleIcon, 'about')}
        </div>
      </nav>
    </>
  );
}
