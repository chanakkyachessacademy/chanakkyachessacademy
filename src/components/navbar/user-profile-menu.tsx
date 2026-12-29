"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { dashboardFor, getPortal } from "@/lib/portal";
import {
  LayoutDashboard,
  LogOut,
  ChevronDown,
  Sparkles,
} from "lucide-react";
import { ThemePresetPicker } from "@/components/theme-preset-picker";
import { ThemeToggle } from "@/components/theme-toggle";

interface UserProfileMenuProps {
  user: any;
  userName: string | null;
  onLogout: () => Promise<void>;
  isLoggingOut: boolean;
}

export function UserProfileMenu({
  user,
  userName,
  onLogout,
  isLoggingOut,
}: UserProfileMenuProps) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const planLabels: Record<string, string> = {
    none: "Free Student",
    beginner: "Beginner: Pawn to King",
    intermediate: "Intermediate: Tactical Mastery",
    advanced: "Advanced: Grandmaster Path",
  };

  const plan = user?.plan || "none";
  const portal = getPortal(user);
  const planDisplay = portal === 'admin' ? 'Administrator' : portal === 'coach' ? 'Coach' : planLabels[plan] || 'Academy Student';

  const initials = (userName || user?.email || "U")
    .substring(0, 2)
    .toUpperCase();

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-2 py-1 pl-1 pr-2.5 rounded-full bg-muted/60 hover:bg-muted border border-border transition-colors outline-none group"
        aria-label="Account menu" aria-expanded={open}
      >
        <div className="w-7 h-7 rounded-full bg-primary/20 text-primary font-bold text-xs flex items-center justify-center border border-primary/30 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
          {initials}
        </div>
        <span className="text-xs font-semibold text-foreground max-w-[100px] truncate">
          {userName || "Student"}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-muted-foreground transition-transform duration-200 ${
            open ? "rotate-180 text-primary" : ""
          }`}
        />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-72 bg-popover text-popover-foreground rounded-2xl border border-border shadow-2xl p-2 z-50 animate-in fade-in-0 zoom-in-95 duration-150 backdrop-blur-xl bg-opacity-95">
          {/* Header Profile Info */}
          <div className="p-3 border-b border-border/60">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-full bg-primary/20 text-primary font-bold text-sm flex items-center justify-center flex-shrink-0 border border-primary/30">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-foreground truncate">
                  {userName || "Academy Student"}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  {user?.email}
                </p>
              </div>
            </div>

            <div className="mt-2.5 flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 text-primary text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate">{planDisplay}</span>
            </div>
          </div>

          {/* Quick Navigation Links */}
          <div className="py-1.5 space-y-0.5">
            <Link
              href={dashboardFor(user)}
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-foreground hover:bg-muted transition-colors"
            >
              <LayoutDashboard className="w-4 h-4 text-primary" />
              <span>My Dashboard</span>
            </Link>

          </div>

          {/* Appearance Options */}
          <div className="py-2 px-3 border-t border-border/60 flex items-center justify-between">
            <span className="text-xs text-muted-foreground font-medium">Appearance</span>
            <div className="flex items-center gap-1">
              <ThemePresetPicker compact />
              <ThemeToggle size="sm" className="h-7 w-7 ml-1" />
            </div>
          </div>

          {/* Sign Out Footer */}
          <div className="pt-1.5 border-t border-border/60">
            <button
              onClick={async () => {
                setOpen(false);
                await onLogout();
              }}
              disabled={isLoggingOut}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-destructive hover:bg-destructive/10 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>{isLoggingOut ? "Signing out..." : "Sign Out"}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
