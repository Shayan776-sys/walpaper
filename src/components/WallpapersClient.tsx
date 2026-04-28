"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { flushSync } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "@/components/Navbar";
import WallpaperGrid from "@/components/WallpaperGrid";
import WallpaperModal from "@/components/WallpaperModal";
import SkeletonGrid from "@/components/SkeletonGrid";
import {
  WallpaperPhoto, WallpaperResponse,
  SourceFilter, OrientationFilter, WallpaperSource,
} from "@/types/wallpaper";

interface Props {
  initialPhotos: WallpaperPhoto[];
  initialHasMore: boolean;
}

const ALL_SOURCES: WallpaperSource[] = ["pexels", "unsplash", "wallhaven", "openverse"];

function makePages(val = 1): Record<string, number> {
  return Object.fromEntries(ALL_SOURCES.map((s) => [s, val]));
}
function makeHasMore(val = true): Record<string, boolean> {
  return Object.fromEntries(ALL_SOURCES.map((s) => [s, val]));
}

const QUERY_MAP: Record<string, string> = {
  wallpaper:    "wallpaper HD desktop",
  nature:       "nature landscape scenery",
  cars:         "cars automotive sports car",
  anime:        "anime digital art illustration",
  technology:   "technology digital futuristic",
  space:        "space galaxy cosmos stars nebula",
  architecture: "architecture building cityscape",
  abstract:     "abstract art colorful digital",
  mountains:    "mountains peak landscape scenic",
  ocean:        "ocean sea beach waves",
  city:         "city skyline urban night",
  animals:      "animals wildlife nature",
};

const CATEGORIES = [
  { id: "wallpaper",    label: "Trending",      icon: "🔥" },
  { id: "nature",       label: "Nature",         icon: "🌿" },
  { id: "cars",         label: "Cars",           icon: "🚗" },
  { id: "anime",        label: "Anime",          icon: "🎌" },
  { id: "technology",   label: "Tech",           icon: "💻" },
  { id: "space",        label: "Space",          icon: "🚀" },
  { id: "architecture", label: "Architecture",   icon: "🏛️" },
  { id: "abstract",     label: "Abstract",       icon: "🎨" },
  { id: "mountains",    label: "Mountains",      icon: "⛰️" },
  { id: "ocean",        label: "Ocean",          icon: "🌊" },
  { id: "city",         label: "City",           icon: "🏙️" },
  { id: "animals",      label: "Animals",        icon: "🐾" },
];

const SOURCE_OPTIONS: { value: SourceFilter; label: string; icon: string }[] = [
  { value: "all",       label: "All Sources", icon: "✦" },
  { value: "pexels",    label: "Vivid",       icon: "🟣" },
  { value: "unsplash",  label: "Artisan",     icon: "🟢" },
  { value: "wallhaven", label: "HQ Walls",    icon: "🟠" },
  { value: "openverse", label: "Commons",     icon: "🔵" },
];

const ORIENTATION_OPTIONS: { value: OrientationFilter; label: string; icon: string }[] = [
  { value: "landscape", label: "Desktop", icon: "🖥️" },
  { value: "portrait",  label: "Mobile",  icon: "📱" },
  { value: "all",       label: "All",     icon: "⊞" },
];

export default function WallpapersClient({ initialPhotos, initialHasMore }: Props) {
  const [photos, setPhotos] = useState<WallpaperPhoto[]>(initialPhotos);
  const [query, setQuery] = useState("wallpaper HD desktop");
  const [activeCategory, setActiveCategory] = useState("wallpaper");
  const [source, setSource] = useState<SourceFilter>("all");
  const [orientation, setOrientation] = useState<OrientationFilter>("landscape");
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [selectedPhoto, setSelectedPhoto] = useState<WallpaperPhoto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState("");

  const pagesRef    = useRef<Record<string, number>>(makePages(1));
  const hasMoreRef  = useRef<Record<string, boolean>>(makeHasMore(initialHasMore));
  const seenIdsRef  = useRef<Set<string>>(new Set(initialPhotos.map((p) => p.id)));
  const sentinelRef = useRef<HTMLDivElement>(null);
  const abortRef    = useRef<AbortController | null>(null);

  const metaRef = useRef({
    hasMore: initialHasMore,
    loadingMore: false,
    loading: false,
    query: "wallpaper HD desktop",
    source: "all" as SourceFilter,
    orientation: "landscape" as OrientationFilter,
  });
  useEffect(() => {
    metaRef.current = { hasMore, loadingMore, loading, query, source, orientation };
  });

  // ── Core fetch ─────────────────────────────────────────────────────────────

  const fetchWallpapers = useCallback(async (
    q: string,
    pages: Record<string, number>,
    append: boolean,
    src: SourceFilter,
    orient: OrientationFilter,
  ) => {
    if (!append) {
      abortRef.current?.abort();
      abortRef.current = new AbortController();
    }
    const signal = abortRef.current?.signal;

    if (append) flushSync(() => setLoadingMore(true));
    else { setLoading(true); setError(null); }

    try {
      const params = new URLSearchParams({ query: q, per_page: "80", source: src, orientation: orient });
      ALL_SOURCES.forEach((s) => params.set(`${s}Page`, String(pages[s] ?? 0)));

      const res = await fetch(`/api/wallpapers?${params}`, { signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: WallpaperResponse = await res.json();

      const fresh = data.photos.filter((p) => !seenIdsRef.current.has(p.id));
      fresh.forEach((p) => seenIdsRef.current.add(p.id));

      if (data.hasMorePerSource) Object.assign(hasMoreRef.current, data.hasMorePerSource);

      if (append) setPhotos((prev) => [...prev, ...fresh]);
      else setPhotos(fresh);

      setHasMore(data.hasMore);
      metaRef.current.hasMore     = data.hasMore;
      metaRef.current.loadingMore = false;
      metaRef.current.loading     = false;
      setLoading(false);
      setLoadingMore(false);
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
      setError("Failed to load wallpapers. Please try again.");
      metaRef.current.loadingMore = false;
      metaRef.current.loading     = false;
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  // ── Advance one page across active sources ─────────────────────────────────

  const loadNextPage = useCallback(() => {
    const m = metaRef.current;
    if (!m.hasMore || m.loadingMore || m.loading) return;

    const activeSrcs = m.source === "all" ? ALL_SOURCES : [m.source as string];
    const pages: Record<string, number> = {};
    for (const s of activeSrcs) {
      if (hasMoreRef.current[s]) {
        pagesRef.current[s] = (pagesRef.current[s] ?? 1) + 1;
        pages[s] = pagesRef.current[s];
      } else {
        pages[s] = 0;
      }
    }

    metaRef.current.loadingMore = true;
    fetchWallpapers(m.query, pages, true, m.source, m.orientation);
  }, [fetchWallpapers]);

  // ── Check sentinel and load if visible ────────────────────────────────────

  const checkAndLoad = useCallback(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    const { top } = sentinel.getBoundingClientRect();
    if (top <= window.innerHeight * 2.5) {
      loadNextPage();
    }
  }, [loadNextPage]);

  // ── Window scroll listener ────────────────────────────────────────────────

  useEffect(() => {
    const onScroll = () => checkAndLoad();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [checkAndLoad]);

  // ── After-fetch trigger ────────────────────────────────────────────────────

  const fetchJustFinished = useRef(false);
  useEffect(() => {
    if (loadingMore || loading) {
      fetchJustFinished.current = true;
      return;
    }
    if (!fetchJustFinished.current) return;
    fetchJustFinished.current = false;

    let raf = requestAnimationFrame(checkAndLoad);
    return () => cancelAnimationFrame(raf);
  }, [loadingMore, loading, checkAndLoad]);

  // ── Initial preload ────────────────────────────────────────────────────────

  const checkAndLoadRef = useRef(checkAndLoad);
  checkAndLoadRef.current = checkAndLoad;
  useEffect(() => {
    const raf = requestAnimationFrame(() => checkAndLoadRef.current());
    return () => cancelAnimationFrame(raf);
  }, []);

  // ── Reset when filters change ──────────────────────────────────────────────

  const isFirstMount = useRef(true);
  useEffect(() => {
    if (isFirstMount.current) { isFirstMount.current = false; return; }

    abortRef.current?.abort();
    pagesRef.current   = makePages(1);
    hasMoreRef.current = makeHasMore(true);
    seenIdsRef.current = new Set();

    setPhotos([]);
    setHasMore(true);
    setLoadingMore(false);
    metaRef.current = { ...metaRef.current, hasMore: true, loadingMore: false, loading: false, query, source, orientation };

    fetchWallpapers(query, makePages(1), false, source, orientation);
  }, [query, source, orientation, fetchWallpapers]);

  // ── Stable photo list ──────────────────────────────────────────────────────

  const stablePhotos = useMemo(() => photos, [photos]);

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleCategoryClick = useCallback((categoryId: string) => {
    setActiveCategory(categoryId);
    setQuery(QUERY_MAP[categoryId] ?? categoryId);
    setSearchInput("");
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim()) {
      setQuery(searchInput.trim());
      setActiveCategory("");
    }
  };

  const handleSearchClear = () => {
    setSearchInput("");
    handleCategoryClick("wallpaper");
  };

  const handleRetry = () => {
    pagesRef.current   = makePages(1);
    hasMoreRef.current = makeHasMore(true);
    seenIdsRef.current = new Set();
    fetchWallpapers(query, makePages(1), false, source, orientation);
  };

  return (
    <div className="min-h-screen bg-[#f0eeff] dark:bg-navy transition-colors duration-300">
      <Navbar
        searchInput={searchInput}
        onSearchChange={setSearchInput}
        onSearchSubmit={handleSearchSubmit}
        onSearchClear={handleSearchClear}
      />

      {/* ── Sticky filter bar ─────────────────────────────────────────────── */}
      <div className="sticky top-16 z-30 bg-[#f0eeff]/90 dark:bg-navy/90 backdrop-blur-md border-b border-indigo-100 dark:border-white/5 shadow-sm shadow-indigo-100/40 dark:shadow-none">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-2.5">
          <div className="flex items-center gap-3">
            {/* Dropdowns — left-pinned, always visible */}
            <div className="flex items-center gap-2 flex-shrink-0">
              <DropdownSelect
                options={SOURCE_OPTIONS}
                value={source}
                onChange={setSource}
                label="Source"
              />
              <DropdownSelect
                options={ORIENTATION_OPTIONS}
                value={orientation}
                onChange={setOrientation}
                label="Type"
              />
            </div>

            <div className="w-px h-5 bg-indigo-200 dark:bg-white/10 flex-shrink-0" />

            {/* Category pills — horizontal scroll */}
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar flex-1 min-w-0">
              {CATEGORIES.map(({ id, label, icon }) => {
                const active = activeCategory === id;
                return (
                  <button
                    key={id}
                    onClick={() => handleCategoryClick(id)}
                    className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all whitespace-nowrap ${
                      active
                        ? "bg-primary text-white shadow-sm shadow-primary/30"
                        : "bg-white dark:bg-white/5 text-slate-600 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-white/10 border border-indigo-100 dark:border-white/10"
                    }`}
                  >
                    <span className="text-base leading-none">{icon}</span>
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ── Main content ──────────────────────────────────────────────────── */}
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="mb-6 flex items-center justify-between flex-wrap gap-3"
        >
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            <span className="bg-gradient-to-r from-primary via-violet-400 to-secondary bg-clip-text text-transparent">
              Discover Wallpapers
            </span>
          </h1>

          <div className="flex flex-wrap gap-2 items-center">
            {activeCategory === "" && (
              <FilterPill label={`"${query}"`} onRemove={() => handleCategoryClick("wallpaper")} />
            )}
            {stablePhotos.length > 0 && !loading && (
              <span className="text-slate-400 text-xs">
                {stablePhotos.length.toLocaleString()} loaded
              </span>
            )}
          </div>
        </motion.div>

        <AnimatePresence mode="wait">
          {loading ? (
            <motion.div key="skeleton" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <SkeletonGrid />
            </motion.div>
          ) : error ? (
            <motion.div key="error" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center py-24">
              <p className="text-5xl mb-4">😕</p>
              <p className="text-red-400 text-xl font-semibold mb-2">{error}</p>
              <button onClick={handleRetry} className="mt-4 px-6 py-2 rounded-full bg-primary text-white font-medium hover:bg-primary-hover transition-colors">
                Try Again
              </button>
            </motion.div>
          ) : (
            <motion.div
              key={`grid-${query}-${source}-${orientation}`}
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}
            >
              <WallpaperGrid photos={stablePhotos} onPhotoClick={setSelectedPhoto} />

              <div ref={sentinelRef} className="py-12 flex flex-col items-center gap-4">
                {loadingMore && (
                  <div className="flex flex-col items-center gap-3">
                    <LoadingRing />
                    <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">
                      Loading more wallpapers…
                    </p>
                  </div>
                )}
                {!hasMore && stablePhotos.length > 0 && (
                  <p className="text-slate-400 text-sm">You&apos;ve seen all wallpapers ✨</p>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── Footer ───────────────────────────────────────────────────────── */}
      <footer className="border-t border-indigo-100 dark:border-white/5">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3">
          <span className="text-xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">WallVerse</span>
          <p className="text-slate-400 text-sm">
            Photos by{" "}
            <a href="https://www.pexels.com" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Pexels</a>
            {", "}
            <a href="https://unsplash.com" target="_blank" rel="noopener noreferrer" className="text-secondary hover:underline">Unsplash</a>
            {", "}
            <a href="https://wallhaven.cc" target="_blank" rel="noopener noreferrer" className="text-orange-400 hover:underline">Wallhaven</a>
            {" & "}
            <a href="https://openverse.org" target="_blank" rel="noopener noreferrer" className="text-teal-500 hover:underline">Openverse</a>
          </p>
        </div>
      </footer>

      <AnimatePresence>
        {selectedPhoto && <WallpaperModal photo={selectedPhoto} onClose={() => setSelectedPhoto(null)} />}
      </AnimatePresence>
    </div>
  );
}

// ── DropdownSelect ──────────────────────────────────────────────────────────

function DropdownSelect<T extends string>({
  options, value, onChange, label,
}: {
  options: { value: T; label: string; icon: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const current = options.find((o) => o.value === value);

  return (
    <div ref={containerRef} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white dark:bg-white/5 border border-indigo-100 dark:border-white/10 text-slate-700 dark:text-slate-300 text-sm font-medium hover:border-primary/40 hover:bg-indigo-50 dark:hover:bg-white/10 transition-all whitespace-nowrap"
      >
        <span className="text-base leading-none">{current?.icon}</span>
        <span className="hidden sm:inline">{current?.label ?? label}</span>
        <ChevronIcon open={open} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="absolute top-full mt-2 right-0 z-50 bg-white dark:bg-card border border-indigo-100 dark:border-white/10 rounded-2xl shadow-xl shadow-indigo-200/40 dark:shadow-black/40 p-1.5 min-w-[150px]"
          >
            {options.map((opt) => {
              const active = value === opt.value;
              return (
                <button
                  key={opt.value}
                  onClick={() => { onChange(opt.value); setOpen(false); }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-left transition-colors ${
                    active
                      ? "bg-primary/10 text-primary font-semibold"
                      : "text-slate-600 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-white/5"
                  }`}
                >
                  <span className="text-base leading-none">{opt.icon}</span>
                  <span className="flex-1">{opt.label}</span>
                  {active && <MiniCheckIcon />}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Small UI components ─────────────────────────────────────────────────────

function FilterPill({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-semibold">
      {label}
      <button onClick={onRemove} className="hover:text-red-400 transition-colors">✕</button>
    </span>
  );
}

function LoadingRing() {
  return (
    <div className="relative w-10 h-10">
      <div className="absolute inset-0 rounded-full border-2 border-indigo-100 dark:border-white/10" />
      <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-primary animate-spin" />
    </div>
  );
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      width="12" height="12" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
      className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`}
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

function MiniCheckIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}
