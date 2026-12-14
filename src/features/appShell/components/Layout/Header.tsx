import { useEffect, useEffectEvent, useState } from 'react';
import { IconMenu2, IconSearch } from '@tabler/icons-react';
import { Container } from '@/components/Container';
import { Button } from '@/components/ui/Button';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { Link } from '@/components/ui/Link';
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from '@/components/ui/NavigationMenu';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/Sheet';
import { Typography } from '@/components/ui/Typography';
import { idiomsLabel } from '@/features/idioms/lib/idiomsLabel';
import { SearchBar } from '@/features/search/components/SearchBar';
import { SearchModal } from '@/features/search/components/SearchModal';
import { ThemeSwitch } from '@/features/theme/components/ThemeSwitch';
import { addresses } from '@/lib/addresses';
import { Logo } from './Logo';

export const Header = () => {
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const handleGlobalShortcutOpen = useEffectEvent((event: KeyboardEvent) => {
    if (isSearchOpen || !isSearchShortcut(event)) {
      return;
    }

    event.preventDefault();
    setIsSearchOpen(true);
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      handleGlobalShortcutOpen(event);
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  return (
    <header className="border-border/40 bg-background/80 sticky top-0 z-50 w-full border-b backdrop-blur-lg">
      <Container className="flex h-16 items-center justify-between">
        <MobileHeader onOpenSearch={() => setIsSearchOpen(true)} />
        <DesktopHeader onOpenSearch={() => setIsSearchOpen(true)} />
      </Container>
      <SearchModal open={isSearchOpen} onOpenChange={setIsSearchOpen} />
    </header>
  );
};

const navItems = [
  { label: '首頁', href: addresses.home.path },
  // After the menus
  { label: '關於我哋', href: addresses.aboutUs.path },
  { label: '點樣貢獻', href: addresses.contribute.path },
] as const;

// The content types, then the tools of 粵拼. /jyutping itself has no page for
// now: see docs/adr/0003
const menus = [
  {
    label: '粵語文化',
    items: [{ label: idiomsLabel, href: addresses.idioms.path }],
  },
  {
    label: '粵拼',
    items: [
      { label: '粵拼Wordle', href: addresses.jyutpingWordle.path },
      { label: '粵拼Ladder', href: addresses.jyutpingLadder.path },
      { label: '粵拼練習', href: addresses.jyutpingPractice.path },
      { label: '粵拼轉換器', href: addresses.jyutpingConverter.path },
    ],
  },
];

type ResponsiveHeaderProps = {
  onOpenSearch: () => void;
};

const MobileHeader = ({ onOpenSearch }: ResponsiveHeaderProps) => {
  return (
    <>
      <div className="flex flex-1 items-center justify-start md:hidden">
        <Sheet>
          <SheetTrigger
            render={
              <Button
                variant="ghost"
                size="icon"
                className="-ml-2"
                aria-label="開啟選單"
              >
                <IconMenu2 />
              </Button>
            }
          />
          <SheetContent side="left">
            <SheetHeader>
              <SheetTitle>
                <Logo />
              </SheetTitle>
            </SheetHeader>
            <div className="mt-8 flex flex-col gap-2 px-6">
              <ButtonLink
                href={navItems[0].href}
                variant="link"
                className="justify-start"
              >
                {navItems[0].label}
              </ButtonLink>
              {menus.map((menu) => (
                <div key={menu.label} className="flex flex-col gap-1">
                  <Typography
                    variant="muted"
                    className="px-3 py-2 text-sm font-medium"
                  >
                    {menu.label}
                  </Typography>
                  <div className="flex flex-col gap-1 pl-3">
                    {menu.items.map((item) => (
                      <ButtonLink
                        key={item.href}
                        href={item.href}
                        variant="link"
                        className="justify-start"
                      >
                        {item.label}
                      </ButtonLink>
                    ))}
                  </div>
                </div>
              ))}
              {navItems.slice(1).map((item) => (
                <ButtonLink
                  key={item.href}
                  href={item.href}
                  variant="link"
                  className="justify-start"
                >
                  {item.label}
                </ButtonLink>
              ))}
            </div>
          </SheetContent>
        </Sheet>
      </div>

      <div className="flex flex-1 items-center justify-center md:hidden">
        <Logo />
      </div>

      <div className="flex flex-1 items-center justify-end md:hidden">
        <ThemeSwitch />
        <Button
          variant="ghost"
          size="icon"
          className="text-muted-foreground"
          onClick={onOpenSearch}
          aria-label="開啟搜尋"
        >
          <IconSearch />
        </Button>
      </div>
    </>
  );
};

const DesktopHeader = ({ onOpenSearch }: ResponsiveHeaderProps) => {
  return (
    <>
      <div className="hidden flex-1 items-center justify-start md:flex">
        <Logo />
      </div>

      <div className="hidden flex-1 items-center justify-center md:flex">
        <nav className="flex items-center gap-1">
          <ButtonLink href={navItems[0].href} variant="link" size="sm">
            {navItems[0].label}
          </ButtonLink>
          <NavigationMenu>
            <NavigationMenuList>
              {menus.map((menu) => (
                <NavigationMenuItem key={menu.label}>
                  <NavigationMenuTrigger>{menu.label}</NavigationMenuTrigger>
                  <NavigationMenuContent>
                    <ul className="w-48">
                      {menu.items.map((item) => (
                        <li key={item.href}>
                          <NavigationMenuLink
                            render={<Link href={item.href}>{item.label}</Link>}
                          />
                        </li>
                      ))}
                    </ul>
                  </NavigationMenuContent>
                </NavigationMenuItem>
              ))}
            </NavigationMenuList>
          </NavigationMenu>
          {navItems.slice(1).map((item) => (
            <ButtonLink
              key={item.href}
              href={item.href}
              variant="link"
              size="sm"
            >
              {item.label}
            </ButtonLink>
          ))}
        </nav>
      </div>

      <div className="hidden flex-1 items-center justify-end gap-2 md:flex">
        <SearchBar className="max-w-[240px]" onOpen={onOpenSearch} />
        <ThemeSwitch />
      </div>
    </>
  );
};

const isSearchShortcut = (event: KeyboardEvent) => {
  return (
    (event.metaKey || event.ctrlKey) &&
    !event.altKey &&
    !event.shiftKey &&
    !event.repeat &&
    event.key.toLowerCase() === 'k'
  );
};
