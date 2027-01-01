"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  GraduationCap,
  PlaySquare,
  Puzzle,
  LayoutGrid,
  Swords,
  Trophy,
  Medal,
  ChevronDown,
  Video,
} from "lucide-react";
import { cn } from "@/utilities/ui";
import { academyConfig } from "@/config/academy.config";

interface DropdownItem {
  title: string;
  description: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

const academyItems: DropdownItem[] = [
{title:'Coaching team',href:'/coaches',description:'',icon:GraduationCap},
{title:'Branches',href:'/branches',description:'',icon:GraduationCap},
{title:'Upcoming events',href:'/events',description:'',icon:GraduationCap},
{title:'Articles',href:'/posts',description:'',icon:GraduationCap},
{title:'Contact',href:'/contact',description:'',icon:GraduationCap},
]
export const learnItems: DropdownItem[] = [
  {title:'Group Classes', href:'/plans#group-classes', description:'Compare online and in-person batches', icon:GraduationCap},
  {
    title: "1-on-1 Private Classes",
    description: `Book personalized coaching with ${academyConfig.coach.name}`,
    href: "/plans#private-classes",
    icon: Video,
    badge: "1-on-1",
  },
  {
    title: "Video Masterclasses",
    description: "Lectures on openings, middlegames & endgame technique",
    href: "/video-classes",
    icon: PlaySquare,
  },
  {title:'Learning Roadmap', href:'/roadmap', description:'Plan your next steps', icon:GraduationCap},
  {title:'FAQ', href:'/faq', description:'Common questions about classes', icon:GraduationCap},
  {
    title: "Curriculum Courses",
    description: "Structured progressive tracks from novice to advanced",
    href: "/courses",
    icon: GraduationCap,
  },
];

export const competeItems: DropdownItem[] = [
  {
    title: "Play a Friend Online",
    description: "Instant real-time live chess match via shareable link",
    href: "/play",
    icon: Swords,
    badge: "Live",
  },
  {
    title: "Games Explorer",
    description: "Grandmaster clashes & academy games with coach insights",
    href: "/games",
    icon: LayoutGrid,
  },
  {
    title: "Tournaments Hub",
    description: "World championships & internal academy league standings",
    href: "/tournaments",
    icon: Trophy,
  },
  {
    title: "Academy Leaderboard",
    description: "Top tactics solvers and most consistent attendees",
    href: "/leaderboard",
    icon: Medal,
  },
  {
    title: "Daily Tactics",
    description: "Daily calculation challenges with interactive engine",
    href: "/puzzles",
    icon: Puzzle,
    badge: "Daily",
  },
  {
    title: "Board Editor",
    description: "Setup custom positions, analyze with Stockfish & copy FEN",
    href: "/fen-converter",
    icon: LayoutGrid,
  },
  {title:'AI Analyzer', href:'/fen-converter#ai-analyzer', description:'Get an explanation of your position', icon:LayoutGrid},
  {title:'Chess Tools', href:'/tools', description:'Explore chess utilities', icon:LayoutGrid},
  {title:'Worksheets', href:'/resources', description:'Open your assigned PDF materials', icon:GraduationCap},
];

interface NavMenuProps {
  label: string;
  items: DropdownItem[];
  activePrefixes: string[];
  currentPath: string;
}

function NavMenu({ label, items, activePrefixes, currentPath }: NavMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const isCurrentSection = activePrefixes.some(
    (prefix) => currentPath === prefix || currentPath.startsWith(`${prefix}/`)
  );

  useEffect(() => {
    function onPointerDownOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointerDownOutside);
    return () => document.removeEventListener("mousedown", onPointerDownOutside);
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative"
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !isOpen) return;
        setIsOpen(false);
        containerRef.current?.querySelector('button')?.focus();
      }}
    >
      <button
        onClick={() => setIsOpen((prev) => !prev)}
        className={cn(
          "flex items-center gap-1 xl:gap-1.5 px-2.5 xl:px-3 py-1.5 rounded-full text-xs xl:text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
          isCurrentSection
            ? "text-primary font-semibold bg-primary/10"
            : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
        )}
        aria-expanded={isOpen}
      >
        <span>{label}</span>
        <ChevronDown
          className={cn(
            "w-3.5 h-3.5 transition-transform duration-200",
            isOpen ? "rotate-180 text-primary" : "text-muted-foreground"
          )}
        />
      </button>

      {isOpen && (
        <div className="absolute top-full left-1/2 -translate-x-1/2 pt-2.5 z-50 w-80 md:w-96 animate-in fade-in-0 zoom-in-95 duration-150">
          <div className="bg-popover/95 text-popover-foreground rounded-2xl border border-border/80 shadow-2xl p-2 backdrop-blur-xl">
            <div className="grid gap-1 max-h-[75vh] overflow-y-auto">
              {items.map((item) => {
                const IconComponent = item.icon;
                const isItemActive =
                  currentPath === item.href ||
                  currentPath.startsWith(`${item.href}/`);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setIsOpen(false)}
                    className={cn(
                      "flex items-start gap-3 p-2.5 rounded-xl transition-all group",
                      isItemActive
                        ? "bg-primary/15 text-primary border border-primary/20"
                        : "hover:bg-muted/80 text-foreground border border-transparent"
                    )}
                  >
                    <div
                      className={cn(
                        "mt-0.5 p-2 rounded-lg flex items-center justify-center transition-colors flex-shrink-0",
                        isItemActive
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "bg-muted text-muted-foreground group-hover:text-primary group-hover:bg-primary/10"
                      )}
                    >
                      <IconComponent className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold truncate leading-snug">
                          {item.title}
                        </span>
                        {item.badge && (
                          <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-primary/15 text-primary border border-primary/25">
                            {item.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                        {item.description}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function DesktopNavigationDropdowns({ currentPath }: { currentPath: string }) {
  return (
    <div className="flex items-center gap-1">
      <NavMenu label="Academy" currentPath={currentPath} activePrefixes={academyItems.map(item=>item.href)} items={academyItems}/>
      <NavMenu
        label="Learning"
        items={learnItems}
        activePrefixes={learnItems.map(item => item.href)}
        currentPath={currentPath}
      />
      <NavMenu
        label="Play"
        items={competeItems}
        activePrefixes={competeItems.map(item => item.href)}
        currentPath={currentPath}
      />
      <Link
        href="/achievements"
        className={cn(
          "px-2.5 xl:px-3 py-1.5 rounded-full text-xs xl:text-sm font-medium transition-colors whitespace-nowrap",
          currentPath === "/achievements" || currentPath.startsWith("/achievements/")
            ? "text-primary font-semibold bg-primary/10"
            : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
        )}
      >
        Achievements
      </Link>
      <Link
        href="/plans"
        className={cn(
          "px-2.5 xl:px-3 py-1.5 rounded-full text-xs xl:text-sm font-medium transition-colors whitespace-nowrap",
          currentPath === "/plans" || currentPath.startsWith("/plans/")
            ? "text-primary font-semibold bg-primary/10"
            : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
        )}
      >
        Fees
      </Link>
    </div>
  );
}
