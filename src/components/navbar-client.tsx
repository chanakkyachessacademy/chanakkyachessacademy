"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Menu,
  LogOut,
  Loader2,
  LayoutDashboard,
  Search,
  Video,
  GraduationCap,
  BrainCircuit,
  Users,
  Swords,
  Scroll,
  Trophy,
  Award,
  Flame,
  Crown,
  Calendar,
  ShieldAlert,
  Settings,
  CreditCard,
  X,
  LayoutGrid,
  BookOpen,
  Mail,
  Compass,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetTitle,
  SheetDescription,
  SheetClose,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/utilities/ui";
import { useRouter, usePathname } from "next/navigation";
import { Logo } from "./Logo/Logo";
import { localPrivateWork } from '@/lib/db/portal'
import { signOutFromDevice } from '@/components/auth/portal-sign-out'
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { DesktopNavigationDropdowns } from "./navbar/nav-dropdowns";
import { dashboardFor } from '@/lib/portal';
import { UserProfileMenu } from "./navbar/user-profile-menu";
import { SoundToggle } from "@/components/sound-toggle";
import { ThemeToggle } from "@/components/theme-toggle";
import { ThemePresetPicker } from "@/components/theme-preset-picker";
import { CommandPalette } from "@/components/command-palette";
import { academyConfig } from "@/config/academy.config";

interface NavItem {
  name: string;
  href: string;
}

interface NavUser {
  id?: string | number;
  email?: string | null;
  name?: string | null;
  roles?: string[] | null;
  plan?: string | null;
  isPremium?: boolean | null;
}

interface NavbarClientProps {
  brand?: import('@/lib/academy/branding').AcademyDisplay;
  user: NavUser | null;
  userName: string | null;
  cmsNavItems: NavItem[];
}

interface SidebarLinkItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  iconClassName?: string;
  badge?: string;
  badgeVariant?: "default" | "outline" | "secondary";
  badgeClassName?: string;
  pulseDot?: boolean;
  highlight?: boolean;
}

function SidebarNavItem({
  item,
  active,
  onNavigate,
}: {
  item: SidebarLinkItem;
  active: boolean;
  onNavigate: () => void;
}) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      className={cn(
        "flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium transition-all",
        active
          ? "bg-primary/15 text-primary font-bold border border-primary/30 shadow-sm"
          : item.highlight
          ? "bg-gradient-to-r from-amber-500/10 to-primary/10 border border-primary/25 text-foreground font-semibold hover:bg-primary/15"
          : "text-foreground/85 hover:bg-muted/70 hover:text-foreground border border-transparent"
      )}
    >
      <span className="flex items-center gap-2.5 min-w-0">
        <Icon className={cn("w-4 h-4 shrink-0", active ? "text-primary" : item.iconClassName)} />
        <span className="truncate">{item.label}</span>
      </span>
      {item.pulseDot && (
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
      )}
      {item.badge && (
        <Badge
          variant={item.badgeVariant || "outline"}
          className={cn("text-[9px] px-1.5 py-0 shrink-0", item.badgeClassName)}
        >
          {item.badge}
        </Badge>
      )}
    </Link>
  );
}

const DEFAULT_DESKTOP_LINKS: NavItem[] = [
  { name: "Articles", href: "/posts" },
  { name: "Contact", href: "/contact" },
];

const RESERVED_SIDEBAR_HREFS = new Set([
  "/",
  "/video-classes",
  "/courses",
  "/puzzles",
  "/plans",
  "/fen-converter",
  "/play",
  "/games",
  "/tournaments",
  "/achievements",
  "/leaderboard",
  "/plans",
  "/posts",
  "/contact",
  "/contacts",
  "/dashboard",
  "/attendance",
  "/coach",
  "/admin",
]);

export function NavbarClient({
  brand,
  user,
  userName,
  cmsNavItems = [],
}: NavbarClientProps) {
  const [isInteractive, setIsInteractive] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [openPath, setOpenPath] = useState<string | null>(null);

  const router = useRouter();
  const pathname = usePathname();
  const isHome = pathname === "/";
  const open = openPath === pathname;
  const setOpen = (next: boolean) => setOpenPath(next ? pathname : null);

  /* ---------------- Scroll background effect ---------------- */
  useEffect(() => {
    setIsInteractive(true);
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  /* ---------------- Logout ---------------- */
  async function handleLogout() {
    try {
      setIsLoggingOut(true);
      const owner = user?.id ? String(user.id) : undefined;
      if (owner && await localPrivateWork(owner).count().catch(() => 0) &&
          !window.confirm("Discard device drafts and unsynced attendance? Cancel to return to your dashboard and save your work.")) return;
      await signOutFromDevice(owner);
      setOpen(false);
      router.push("/");
      router.refresh();
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      setIsLoggingOut(false);
    }
  }

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href === "/contact") {
      return pathname === "/contact" || pathname === "/contacts" || pathname.startsWith("/contact/");
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  // Merge CMS nav items with default Posts & Contact links (deduplicated by normalized href)
  const desktopExtraLinks = useMemo(() => {
    const seen = new Set<string>(["/plans"]);
    const merged: NavItem[] = [];

    for (const item of cmsNavItems) {
      const normalized = item.href.replace(/\/+$/, "") || "/";
      if (!seen.has(normalized)) {
        seen.add(normalized);
        merged.push(item);
      }
    }

    for (const item of DEFAULT_DESKTOP_LINKS) {
      const normalized = item.href.replace(/\/+$/, "") || "/";
      if (!seen.has(normalized)) {
        seen.add(normalized);
        merged.push(item);
      }
    }

    return merged;
  }, [cmsNavItems]);

  const extraCmsSidebarItems = useMemo(
    () =>
      cmsNavItems.filter((item) => {
        const normalized = item.href.replace(/\/+$/, "") || "/";
        return !RESERVED_SIDEBAR_HREFS.has(normalized);
      }),
    [cmsNavItems]
  );

  // Theme controls available to developers/administrators only
  const isDeveloper =
    process.env.NODE_ENV === "development" || Boolean(user?.roles?.includes("admin"));
  const dashboard = dashboardFor(user);

  const userPlan = user?.plan ? user.plan.toUpperCase() : "FREE EXPLORER";
  const isUserPremium = user?.isPremium;

  const learnLinks: SidebarLinkItem[] = [
    {
      href: "/video-classes",
      label: "Video Classes",
      icon: Video,
      iconClassName: "text-primary",
      badge: "Protected",
      badgeVariant: "outline",
      badgeClassName: "border-primary/30 text-primary",
    },
    {
      href: "/courses",
      label: "Curriculum Courses",
      icon: GraduationCap,
      iconClassName: "text-emerald-500",
    },
    {
      href: "/puzzles",
      label: "Daily Tactical Puzzles",
      icon: BrainCircuit,
      iconClassName: "text-amber-500",
      pulseDot: true,
    },
    {
      href: "/plans",
      label: "1-on-1 Private Coaching",
      icon: Users,
      iconClassName: "text-indigo-500",
      badge: "1-on-1",
      badgeVariant: "default",
      badgeClassName: "bg-primary/20 text-primary border-0",
    },
    {
      href: "/fen-converter",
      label: "Board Editor & Analysis",
      icon: LayoutGrid,
      iconClassName: "text-sky-500",
    },
  ];

  const arenaLinks: SidebarLinkItem[] = [
    {
      href: "/play",
      label: "Play Chess Online (1v1)",
      icon: Swords,
      iconClassName: "text-emerald-500",
      badge: "Live",
      badgeVariant: "default",
      badgeClassName: "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30",
    },
    {
      href: "/games",
      label: "Games Explorer (Stockfish 17)",
      icon: Scroll,
      iconClassName: "text-slate-400",
    },
    {
      href: "/tournaments",
      label: "Tournaments",
      icon: Trophy,
      iconClassName: "text-amber-500",
    },
    {
      href: "/achievements",
      label: "Hall of Fame & Trophies",
      icon: Award,
      iconClassName: "text-amber-400",
    },
    {
      href: "/leaderboard",
      label: "Leaderboard",
      icon: Flame,
      iconClassName: "text-orange-500",
    },
  ];

  const exploreLinks: SidebarLinkItem[] = [
{label:'Coaching team',href:'/coaches',icon:ExternalLink,iconClassName:'text-primary'},
{label:'Branches',href:'/branches',icon:ExternalLink,iconClassName:'text-primary'},
{label:'Upcoming events',href:'/events',icon:ExternalLink,iconClassName:'text-primary'},
{label:'Chess tools',href:'/tools',icon:ExternalLink,iconClassName:'text-primary'},
{label:'Learning roadmap',href:'/roadmap',icon:ExternalLink,iconClassName:'text-primary'},
{label:'Worksheets',href:'/resources',icon:ExternalLink,iconClassName:'text-primary'},
{label:'FAQ',href:'/faq',icon:ExternalLink,iconClassName:'text-primary'},

    {
      href: "/plans",
      label: "Coaching fees",
      icon: Crown,
      iconClassName: "text-primary",
      badge: "Monthly",
      badgeVariant: "default",
      badgeClassName: "bg-primary text-primary-foreground font-bold",
      highlight: true,
    },
    {
      href: "/posts",
      label: "Articles & Chess Insights",
      icon: BookOpen,
      iconClassName: "text-primary",
    },
    {
      href: "/contact",
      label: "Contact & Admissions",
      icon: Mail,
      iconClassName: "text-amber-500",
    },
    ...extraCmsSidebarItems.map((item) => ({
      href: item.href,
      label: item.name,
      icon: ExternalLink,
      iconClassName: "text-muted-foreground",
    })),
  ];

  return (
    <>
      <header
        data-interactive={isInteractive}
        className={cn(
          "fixed top-0 left-0 right-0 w-full z-50 transition-all duration-300",
          isHome
            ? isScrolled
              ? "bg-background/95 backdrop-blur-md border-b border-border/70 py-2.5 shadow-sm"
              : "bg-background/70 dark:bg-background/40 backdrop-blur-md border-b border-border/40 dark:border-white/10 py-3"
            : "bg-background/95 backdrop-blur-md border-b border-border/70 py-2.5 shadow-sm"
        )}
      >
        <div className="container mx-auto px-4 md:px-6 flex items-center justify-between gap-2 xl:gap-4">
          {/* Brand Logo */}
          <div className="min-w-0">
            <Logo brand={brand} />
          </div>

          {/* ===================== DESKTOP NAVIGATION ===================== */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center gap-1 shrink-0 whitespace-nowrap"
          >
            <DesktopNavigationDropdowns currentPath={pathname} />
            {desktopExtraLinks.filter(item=>!["/posts","/contact"].includes(item.href)).slice(0,1).map((item) => (
              <Link
                key={item.name + item.href}
                href={item.href}
                className={cn(
                  "px-2.5 xl:px-3 py-1.5 rounded-full text-xs xl:text-sm font-medium transition-colors whitespace-nowrap",
                  isActive(item.href)
                    ? "text-primary font-semibold bg-primary/10"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                )}
              >
                {item.name}
              </Link>
            ))}
          </nav>

          {/* ===================== USER ACTIONS (DESKTOP) ===================== */}
          <div className="hidden lg:flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1 border-r pr-2 mr-0.5 border-border/60">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => window.dispatchEvent(new CustomEvent("open-command-palette"))}
                className="h-8 w-8 rounded-full text-muted-foreground hover:text-foreground"
                title="Quick Search (Ctrl+K)"
                aria-label="Quick Search"
              >
                <Search className="w-4 h-4" />
              </Button>
              <SoundToggle size="icon" className="h-8 w-8 rounded-full" />
              {isDeveloper && <ThemePresetPicker />}
              <ThemeToggle size="icon" className="h-8 w-8 rounded-full" />
            </div>
            {user ? (
              <>
                {/* Quick direct access to Dashboard */}
                <Button
                  asChild
                  variant="ghost"
                  size="sm"
                  className={cn(
                    "rounded-full gap-1.5 text-xs font-semibold px-3 h-8 transition-colors",
                    isActive(dashboard)
                      ? "bg-primary/15 text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                  )}
                >
                  <Link href={dashboard}>
                    <LayoutDashboard className="w-3.5 h-3.5 text-primary" />
                    <span className="hidden xl:inline">Dashboard</span>
                  </Link>
                </Button>

                {/* Notification Bell */}
                <NotificationBell userId={String(user?.id || "")} />

                {/* Comprehensive User Profile Dropdown Menu */}
                <UserProfileMenu
                  user={user}
                  userName={userName}
                  onLogout={handleLogout}
                  isLoggingOut={isLoggingOut}
                />
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/login"
                  className="text-xs font-semibold text-muted-foreground hover:text-foreground px-3 py-1.5 rounded-full hover:bg-muted/50 transition-colors"
                >
                  Player Login
                </Link>
                <Button
                  asChild
                  size="sm"
                  className="rounded-full px-4 h-8 text-xs font-semibold shadow-sm"
                >
                  <Link href="/register">Join Academy</Link>
                </Button>
              </div>
            )}
          </div>

          {/* ===================== MOBILE & TABLET TRIGGER ===================== */}
          <div className="flex shrink-0 items-center gap-1 lg:hidden">
            <ThemeToggle size="icon" className="h-8 w-8" />
            <Button
              variant="ghost"
              size="icon"
              onClick={() => window.dispatchEvent(new CustomEvent("open-command-palette"))}
              className="h-8 w-8 text-muted-foreground hover:text-foreground"
              title="Search (Cmd+K)"
              aria-label="Open command search"
            >
              <Search className="w-4 h-4" />
            </Button>
            <SoundToggle size="icon" className="h-8 w-8" />
            {user && <NotificationBell userId={String(user?.id || "")} />}
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button
                  aria-label="Open navigation menu"
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 rounded-full"
                >
                  <Menu className="w-5 h-5" />
                </Button>
              </SheetTrigger>

              {/* SIDEBAR DRAWER */}
              <SheetContent
                side="right"
                hideCloseButton
                className="bg-card/95 dark:bg-zinc-950/95 backdrop-blur-2xl border-l border-border/80 shadow-[-16px_0_40px_rgba(0,0,0,0.35)] w-[88vw] max-w-sm sm:w-96 p-0 flex flex-col justify-between text-foreground z-[100]"
              >
                <SheetTitle className="sr-only">Academy Navigation Menu</SheetTitle>
                <SheetDescription className="sr-only">Academy navigation drawer</SheetDescription>

                {/* Header with single crisp close button */}
                <div className="p-4 sm:p-5 pb-3 border-b border-border/70 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <Logo brand={brand} />
                    <p className="text-[11px] text-muted-foreground font-medium mt-1 truncate">
                      {brand?.name ?? academyConfig.name}
                    </p>
                  </div>
                  <SheetClose asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Close navigation menu"
                      className="h-8 w-8 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/70 shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </SheetClose>
                </div>

                {/* Scrollable Navigation Body */}
                <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3 flex flex-col gap-5">
                  {/* Quick Command Search Bar */}
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      setTimeout(() => {
                        window.dispatchEvent(new CustomEvent("open-command-palette"));
                      }, 150);
                    }}
                    className="flex items-center justify-between w-full px-3 py-2 rounded-xl bg-muted/50 hover:bg-muted border border-border/70 text-xs text-muted-foreground transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <Search className="w-3.5 h-3.5 text-primary" />
                      <span>Search courses, puzzles, pages...</span>
                    </span>
                    <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-background border border-border">
                      ⌘K
                    </kbd>
                  </button>

                  {/* 1. Student Identity & Plan Status Card */}
                  {user ? (
                    <div className="p-3.5 rounded-2xl bg-gradient-to-br from-primary/10 via-primary/5 to-muted/40 border border-primary/20 shadow-sm space-y-2.5">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-primary/20 text-primary font-bold text-sm flex items-center justify-center shrink-0 border border-primary/30 shadow-sm">
                          {(userName || user?.email || "U").substring(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-bold text-foreground truncate">
                              {userName || "Student"}
                            </p>
                            <Badge
                              variant={isUserPremium ? "default" : "secondary"}
                              className="text-[9px] px-1.5 py-0 font-extrabold uppercase shrink-0"
                            >
                              {userPlan}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-primary/15 flex items-center justify-between text-xs">
                        <Link
                          href={dashboard}
                          onClick={() => setOpen(false)}
                          className="text-primary hover:underline font-semibold flex items-center gap-1"
                        >
                          <LayoutDashboard className="w-3.5 h-3.5" />
                          Dashboard
                        </Link>
                        <Link
                          href="/plans"
                          onClick={() => setOpen(false)}
                          className="text-muted-foreground hover:text-foreground font-medium flex items-center gap-1"
                        >
                          <CreditCard className="w-3 h-3 text-amber-500" />
                          Coaching fees
                        </Link>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 rounded-2xl bg-muted/40 border border-border/80 text-center space-y-3">
                      <div className="w-10 h-10 mx-auto rounded-full bg-primary/15 text-primary flex items-center justify-center">
                        <Crown className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold">
                          Welcome to {academyConfig.shortName || "Academy"}
                        </h4>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Log in to track your rating, video classes, and private coaching.
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <Button asChild variant="outline" size="sm" className="rounded-xl font-semibold">
                          <Link href="/login" onClick={() => setOpen(false)}>
                            Player Login
                          </Link>
                        </Button>
                        <Button
                          asChild
                          size="sm"
                          className="rounded-xl font-semibold bg-primary text-primary-foreground"
                        >
                          <Link href="/register" onClick={() => setOpen(false)}>
                            Join Now
                          </Link>
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Group A: Learning & Masterclasses */}
                  <div className="space-y-1">
                    <p className="text-[10px] font-extrabold uppercase text-muted-foreground/80 tracking-wider px-2 mb-1.5 flex items-center gap-1.5">
                      <GraduationCap className="w-3 h-3 text-primary" />
                      Learn &amp; Master
                    </p>
                    {learnLinks.map((item) => (
                      <SidebarNavItem
                        key={item.href}
                        item={item}
                        active={isActive(item.href)}
                        onNavigate={() => setOpen(false)}
                      />
                    ))}
                  </div>

                  {/* Group B: Arena & Competition */}
                  <div className="space-y-1">
                    <p className="text-[10px] font-extrabold uppercase text-muted-foreground/80 tracking-wider px-2 mb-1.5 flex items-center gap-1.5">
                      <Swords className="w-3 h-3 text-amber-500" />
                      Play &amp; Arena
                    </p>
                    {arenaLinks.map((item) => (
                      <SidebarNavItem
                        key={item.href}
                        item={item}
                        active={isActive(item.href)}
                        onNavigate={() => setOpen(false)}
                      />
                    ))}
                  </div>

                  {/* Group C: Plans, Articles & Contact */}
                  <div className="space-y-1">
                    <p className="text-[10px] font-extrabold uppercase text-muted-foreground/80 tracking-wider px-2 mb-1.5 flex items-center gap-1.5">
                      <Compass className="w-3 h-3 text-amber-400" />
                      Plans &amp; Academy
                    </p>
                    {exploreLinks.map((item) => (
                      <SidebarNavItem
                        key={item.href}
                        item={item}
                        active={isActive(item.href)}
                        onNavigate={() => setOpen(false)}
                      />
                    ))}
                  </div>

                  {/* Group D: Account & Portals (if logged in) */}
                  {user && (
                    <div className="space-y-1">
                      <p className="text-[10px] font-extrabold uppercase text-muted-foreground/80 tracking-wider px-2 mb-1.5 flex items-center gap-1.5">
                        <Settings className="w-3 h-3 text-slate-400" />
                        Account
                      </p>

                      <SidebarNavItem
                        item={{
                          href: dashboard,
                          label: "My Dashboard",
                          icon: LayoutDashboard,
                          iconClassName: "text-primary",
                        }}
                        active={isActive(dashboard)}
                        onNavigate={() => setOpen(false)}
                      />

                    </div>
                  )}
                </div>

                {/* Sidebar Drawer Footer */}
                <div className="p-4 border-t border-border/80 bg-muted/20 space-y-3">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs font-semibold text-muted-foreground">
                      Appearance &amp; Audio
                    </span>
                    <div className="flex items-center gap-1.5">
                      <SoundToggle size="sm" className="h-7 w-7" />
                      {isDeveloper && <ThemePresetPicker compact />}
                      <ThemeToggle size="sm" className="h-7 w-7" />
                    </div>
                  </div>

                  {user ? (
                    <Button
                      onClick={handleLogout}
                      variant="outline"
                      disabled={isLoggingOut}
                      className="w-full gap-2 rounded-xl text-destructive hover:bg-destructive/10 hover:border-destructive/30 h-10 font-semibold"
                    >
                      {isLoggingOut ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <LogOut className="w-4 h-4" />
                      )}
                      Sign Out
                    </Button>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <Button asChild variant="outline" className="rounded-xl h-10 font-semibold">
                        <Link href="/login" onClick={() => setOpen(false)}>
                          Player Login
                        </Link>
                      </Button>
                      <Button
                        asChild
                        className="rounded-xl h-10 font-semibold bg-primary text-primary-foreground"
                      >
                        <Link href="/register" onClick={() => setOpen(false)}>
                          Join Academy
                        </Link>
                      </Button>
                    </div>
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      {/* Global Command Palette (Cmd+K) */}
      <CommandPalette />
    </>
  );
}
