"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useTheme } from "./ThemeProvider";

interface NavbarProps {
  searchInput: string;
  onSearchChange: (val: string) => void;
  onSearchSubmit: (e: React.FormEvent) => void;
  onSearchClear: () => void;
  searchPlaceholder?: string;
}

export default function Navbar({ searchInput, onSearchChange, onSearchSubmit, onSearchClear, searchPlaceholder = "Search wallpapers..." }: NavbarProps) {
  const { theme, toggle } = useTheme();
  const pathname = usePathname();
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const handleClear = () => {
    onSearchChange("");
    onSearchClear();
  };

  return (
    <nav className="sticky top-0 z-50 border-b border-indigo-100 dark:border-white/5 bg-white/80 dark:bg-navy/80 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Logo + nav tabs */}
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-4 flex-shrink-0">
            <Link href="/">
              <span className="text-2xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent select-none">
                WallVerse
              </span>
            </Link>
            <div className="hidden sm:flex items-center gap-1 bg-indigo-50 dark:bg-white/5 rounded-full p-1 border border-indigo-100 dark:border-white/10">
              <Link
                href="/"
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium transition-all ${
                  pathname === "/"
                    ? "bg-white dark:bg-card text-primary shadow-sm"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                }`}
              >
                <ImageIcon /> Wallpapers
              </Link>
              <Link
                href="/videos"
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium transition-all ${
                  pathname === "/videos"
                    ? "bg-white dark:bg-card text-primary shadow-sm"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                }`}
              >
                <VideoIcon /> Videos
              </Link>
            </div>
          </motion.div>

          {/* Desktop search */}
          <motion.form initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} onSubmit={onSearchSubmit} className="hidden sm:flex flex-1 max-w-xl">
            <div className="relative w-full">
              <input
                type="text"
                value={searchInput}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full pl-4 pr-20 py-2.5 rounded-full bg-indigo-50 dark:bg-card border border-indigo-100 dark:border-white/10 text-gray-900 dark:text-white placeholder-indigo-300 dark:placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all text-sm"
              />
              {/* Clear button */}
              <AnimatePresence>
                {searchInput && (
                  <motion.button
                    type="button"
                    initial={{ opacity: 0, scale: 0.7 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.7 }}
                    transition={{ duration: 0.15 }}
                    onClick={handleClear}
                    className="absolute right-10 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/10 transition-colors"
                    aria-label="Clear search"
                  >
                    <XIcon />
                  </motion.button>
                )}
              </AnimatePresence>
              {/* Search submit */}
              <button
                type="submit"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-primary hover:bg-primary-hover text-white transition-colors"
                aria-label="Search"
              >
                <SearchIcon />
              </button>
            </div>
          </motion.form>

          {/* Right actions */}
          <div className="flex items-center gap-2">
            <button
              className="sm:hidden p-2 rounded-full text-indigo-400 dark:text-slate-400 hover:bg-indigo-50 dark:hover:bg-card transition-colors"
              onClick={() => setMobileSearchOpen((v) => !v)}
              aria-label="Toggle search"
            >
              <SearchIcon />
            </button>
            <motion.button
              whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}
              onClick={toggle}
              className="p-2 rounded-full text-indigo-400 dark:text-slate-400 hover:bg-indigo-50 dark:hover:bg-card transition-colors"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? <SunIcon /> : <MoonIcon />}
            </motion.button>
          </div>
        </div>

        {/* Mobile search */}
        {mobileSearchOpen && (
          <motion.form
            initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
            onSubmit={(e) => { onSearchSubmit(e); setMobileSearchOpen(false); }}
            className="sm:hidden pb-3"
          >
            <div className="relative">
              <input
                type="text"
                value={searchInput}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder}
                autoFocus
                className="w-full pl-4 pr-20 py-2.5 rounded-full bg-indigo-50 dark:bg-card border border-indigo-100 dark:border-white/10 text-gray-900 dark:text-white placeholder-indigo-300 dark:placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="absolute right-10 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                >
                  <XIcon />
                </button>
              )}
              <button type="submit" className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-primary text-white">
                <SearchIcon />
              </button>
            </div>
          </motion.form>
        )}
      </div>
    </nav>
  );
}

function XIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="5" />
      <line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" />
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
      <line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" />
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
    </svg>
  );
}

function ImageIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" />
      <polyline points="21 15 16 10 5 21" />
    </svg>
  );
}

function VideoIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="23 7 16 12 23 17 23 7" /><rect x="1" y="5" width="15" height="14" rx="2" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}
