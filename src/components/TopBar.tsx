import Image from 'next/image';
import { MenuButton } from './MenuButton';

/** Logo and menu. During a game phones skip it to save space: the menu button is in GamePanel. */
export function TopBar({ inGame = false }: { inGame?: boolean }) {
  return (
    <header className={`py-3 px-3 sm:px-6 ${inGame ? 'hidden sm:block' : ''}`}>
      <div className={`${inGame ? 'max-w-[560px] lg:max-w-[856px]' : 'max-w-5xl'} mx-auto flex items-center justify-between gap-3`}>
        <Image
          src="/SkrabbleKeeperLogo.svg"
          alt="Skrabble Keeper"
          width={280}
          height={130}
          priority
          className="h-12 sm:h-16 w-auto"
        />
        <MenuButton className="flex text-primary hover:bg-surface" />
      </div>
    </header>
  );
}
