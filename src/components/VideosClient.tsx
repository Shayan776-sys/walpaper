"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { flushSync } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "@/components/Navbar";
import VideoGrid from "@/components/VideoGrid";
import VideoModal from "@/components/VideoModal";
import {
  VideoItem, VideoResponse,
  VideoSource, VideoSourceFilter, VideoOrientationFilter,
} from "@/types/video";
// VideoSourceFilter kept for fetchVideos signature; source is always "all" in this component

interface Props {
  initialVideos: VideoItem[];
  initialHasMore: boolean;
}

const ALL_VIDEO_SOURCES: VideoSource[] = ["pexels", "pixabay"];

function makePages(val = 1): Record<string, number> {
  return Object.fromEntries(ALL_VIDEO_SOURCES.map((s) => [s, val]));
}
function makeHasMore(val = true): Record<string, boolean> {
  return Object.fromEntries(ALL_VIDEO_SOURCES.map((s) => [s, val]));
}

const VIDEO_QUERY_MAP: Record<string, string> = {
  trending:     "nature cinematic beautiful",
  nature:       "nature forest waterfall",
  city:         "city urban timelapse street",
  ocean:        "ocean waves beach sea",
  space:        "space stars cosmos",
  technology:   "technology digital abstract",
  animals:      "animals wildlife birds",
  cars:         "cars racing driving road",
  people:       "people lifestyle portrait",
  travel:       "travel adventure landscape",
  mountains:    "mountains hiking scenic",
  abstract:     "abstract colorful motion",
};

const VIDEO_CATEGORIES = [
  { id: "trending",   label: "Trending",    icon: "🔥" },
  { id: "nature",     label: "Nature",      icon: "🌿" },
  { id: "city",       label: "City",        icon: "🏙️" },
  { id: "ocean",      label: "Ocean",       icon: "🌊" },
  { id: "space",      label: "Space",       icon: "🚀" },
  { id: "technology", label: "Tech",        icon: "💻" },
  { id: "animals",    label: "Animals",     icon: "🐾" },
  { id: "cars",       label: "Cars",        icon: "🚗" },
  { id: "people",     label: "People",      icon: "👥" },
  { id: "travel",     label: "Travel",      icon: "✈️" },
  { id: "mountains",  label: "Mountains",   icon: "⛰️" },
  { id: "abstract",   label: "Abstract",    icon: "🎨" },
];

const ORIENTATION_OPTIONS: { value: VideoOrientationFilter; label: string; icon: string }[] = [
  { value: "landscape", label: "Landscape", icon: "🖥️" },
  { value: "portrait",  label: "Portrait",  icon: "📱" },
  { value: "all",       label: "All",       icon: "⊞" },
];

export default function VideosClient({ initialVideos, initialHasMore }: Props) {
  const [videos, setVideos]             = useState<VideoItem[]>(initialVideos);
  const [query, setQuery]               = useState("nature cinematic beautiful");
  const [activeCategory, setActiveCategory] = useState("trending");
  const [orientation, setOrientation]   = useState<VideoOrientationFilter>("landscape");
  const [loading, setLoading]           = useState(false);
  const [loadingMore, setLoadingMore]   = useState(false);
  const [hasMore, setHasMore]           = useState(initialHasMore);
  const [selectedVideo, setSelectedVideo] = useState<VideoItem | null>(null);
  const [error, setError]               = useState<string | null>(null);
  const [searchInput, setSearchInput]   = useState("");

  const pagesRef   = useRef<Record<string, number>>(makePages(1));
  const hasMoreRef = useRef<Record<string, boolean>>(makeHasMore(initialHasMore));
  const seenIdsRef = useRef<Set<string>>(new Set(initialVideos.map((v) => v.id)));
  const sentinelRef = useRef<HTMLDivElement>(null);
  const abortRef   = useRef<AbortController | null>(null);

  const metaRef = useRef({
    hasMore: initialHasMore,
    loadingMore: false,
    loading: false,
    query: "nature cinematic beautiful",
    source: "all" as VideoSourceFilter,
    orientation: "landscape" as VideoOrientationFilter,
  });
  useEffect(() => {
    metaRef.current = { hasMore, loadingMore, loading, query, source: "all", orientation };
  });

  // ── Core fetch ─────────────────────────────────────────────────────────────

  const fetchVideos = useCallback(async (
    q: string,
    pages: Record<string, number>,
    append: boolean,
    src: VideoSourceFilter,
    orient: VideoOrientationFilter,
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
      ALL_VIDEO_SOURCES.forEach((s) => params.set(`${s}Page`, String(pages[s] ?? 0)));

      const res = await fetch(`/api/videos?${params}`, { signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: VideoResponse = await res.json();

      const fresh = data.videos.filter((v) => !seenIdsRef.current.has(v.id));
      fresh.forEach((v) => seenIdsRef.current.add(v.id));

      if (data.hasMorePerSource) Object.assign(hasMoreRef.current, data.hasMorePerSource);

      if (append) setVideos((prev) => [...prev, ...fresh]);
      else setVideos(fresh);

      setHasMore(data.hasMore);
      metaRef.current.hasMore     = data.hasMore;
      metaRef.current.loadingMore = false;
      metaRef.current.loading     = false;
      setLoading(false);
      setLoadingMore(false);
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
      setError("Failed to load videos. Please try again.");
      metaRef.current.loadingMore = false;
      metaRef.current.loading     = false;
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  // ── Advance one page ───────────────────────────────────────────────────────

  const loadNextPage = useCallback(() => {
    const m = metaRef.current;
    if (!m.hasMore || m.loadingMore || m.loading) return;

    const activeSrcs = m.source === "all" ? ALL_VIDEO_SOURCES : [m.source as string];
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
    fetchVideos(m.query, pages, true, m.source, m.orientation);
  }, [fetchVideos]);

  // ── IntersectionObserver infinite scroll ──────────────────────────────────
  // Stable observer — always reads latest loadNextPage via ref

  const loadNextPageRef = useRef(loadNextPage);
  loadNextPageRef.current = loadNextPage;

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) loadNextPageRef.current(); },
      { rootMargin: "1500px" },  // start loading well before sentinel enters viewport
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []); // intentional empty deps — uses ref for latest function

  // ── Re-check after each fetch (sentinel may still be intersecting) ─────────

  const fetchJustFinished = useRef(false);
  useEffect(() => {
    if (loadingMore || loading) { fetchJustFinished.current = true; return; }
    if (!fetchJustFinished.current) return;
    fetchJustFinished.current = false;

    // Give the DOM one frame to paint new cards, then check sentinel position
    const raf = requestAnimationFrame(() => {
      const sentinel = sentinelRef.current;
      if (!sentinel) return;
      const { top } = sentinel.getBoundingClientRect();
      if (top < window.innerHeight + 1500) loadNextPageRef.current();
    });
    return () => cancelAnimationFrame(raf);
  }, [loadingMore, loading]);

  // ── Initial preload ────────────────────────────────────────────────────────

  const isFirstMount = useRef(true);
  useEffect(() => {
    if (isFirstMount.current) {
      // Kick off page 2 immediately on mount
      const raf = requestAnimationFrame(() => loadNextPageRef.current());
      isFirstMount.current = false;
      return () => cancelAnimationFrame(raf);
    }
  }, []);

  // ── Reset on filter change ─────────────────────────────────────────────────

  const filterIsFirstMount = useRef(true);
  useEffect(() => {
    if (filterIsFirstMount.current) { filterIsFirstMount.current = false; return; }

    abortRef.current?.abort();
    pagesRef.current   = makePages(1);
    hasMoreRef.current = makeHasMore(true);
    seenIdsRef.current = new Set();

    setVideos([]);
    setHasMore(true);
    setLoadingMore(false);
    metaRef.current = { ...metaRef.current, hasMore: true, loadingMore: false, loading: false, query, source: "all", orientation };

    fetchVideos(query, makePages(1), false, "all", orientation);
  }, [query, orientation, fetchVideos]);

  // ── Stable video list ──────────────────────────────────────────────────────

  const stableVideos = useMemo(() => videos, [videos]);

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleCategoryClick = useCallback((id: string) => {
    setActiveCategory(id);
    setQuery(VIDEO_QUERY_MAP[id] ?? id);
    setSearchInput("");
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim()) { setQuery(searchInput.trim()); setActiveCategory(""); }
  };

  const handleSearchClear = () => {
    setSearchInput("");
    handleCategoryClick("trending");
  };

  const handleRetry = () => {
    pagesRef.current   = makePages(1);
    hasMoreRef.current = makeHasMore(true);
    seenIdsRef.current = new Set();
    fetchVideos(query, makePages(1), false, "all", orientation);
  };

  return (
    <div className="min-h-screen bg-[#f0eeff] dark:bg-navy transition-colors duration-300">
      <Navbar
        searchInput={searchInput}
        onSearchChange={setSearchInput}
        onSearchSubmit={handleSearchSubmit}
        onSearchClear={handleSearchClear}
        searchPlaceholder="Search videos..."
      />

      {/* ── Sticky filter bar ─────────────────────────────────────────────── */}
      <div className="sticky top-16 z-30 bg-[#f0eeff]/90 dark:bg-navy/90 backdrop-blur-md border-b border-indigo-100 dark:border-white/5 shadow-sm shadow-indigo-100/40 dark:shadow-none">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-2.5">
          <div className="flex items-center gap-3">
            {/* Orientation dropdown — left-pinned, always visible */}
            <div className="flex-shrink-0">
              <DropdownSelect options={ORIENTATION_OPTIONS} value={orientation} onChange={setOrientation} label="Type" />
            </div>

            <div className="w-px h-5 bg-indigo-200 dark:bg-white/10 flex-shrink-0" />

            {/* Category pills — horizontal scroll */}
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar flex-1 min-w-0">
              {VIDEO_CATEGORIES.map(({ id, label, icon }) => {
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

      {/* ── Main ──────────────────────────────────────────────────────────── */}
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}
          className="mb-6 flex items-center justify-between flex-wrap gap-3"
        >
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            <span className="bg-gradient-to-r from-primary via-violet-400 to-secondary bg-clip-text text-transparent">
              Discover Videos
            </span>
          </h1>
          <div className="flex flex-wrap gap-2 items-center">
            {activeCategory === "" && (
              <FilterPill label={`"${query}"`} onRemove={() => handleCategoryClick("trending")} />
            )}
            {stableVideos.length > 0 && !loading && (
              <span className="text-slate-400 text-xs">{stableVideos.length.toLocaleString()} loaded</span>
            )}
          </div>
        </motion.div>

        <AnimatePresence mode="wait">
          {loading ? (
            <motion.div key="skeleton" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <VideoSkeletonGrid />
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
              key={`grid-${query}-${orientation}`}
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}
            >
              <VideoGrid videos={stableVideos} onVideoClick={setSelectedVideo} />

              {stableVideos.length === 0 && !loading && (
                <div className="text-center py-24">
                  <p className="text-5xl mb-4">🎬</p>
                  <p className="text-slate-500 dark:text-slate-400 text-lg">No videos found. Try a different search.</p>
                </div>
              )}

              {/* Sentinel */}
              <div ref={sentinelRef} className="py-12 flex flex-col items-center gap-4">
                {loadingMore && (
                  <div className="flex flex-col items-center gap-3">
                    <LoadingRing />
                    <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">Loading more videos…</p>
                  </div>
                )}
                {!hasMore && stableVideos.length > 0 && (
                  <p className="text-slate-400 text-sm">You&apos;ve seen all videos ✨</p>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer */}
      <footer className="border-t border-indigo-100 dark:border-white/5">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3">
          <span className="text-xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">WallVerse</span>
          <p className="text-slate-400 text-sm">
            Videos by{" "}
            <a href="https://www.pexels.com/videos" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Pexels</a>
            {" & "}
            <a href="https://pixabay.com/videos" target="_blank" rel="noopener noreferrer" className="text-amber-500 hover:underline">Pixabay</a>
          </p>
        </div>
      </footer>

      <AnimatePresence>
        {selectedVideo && <VideoModal video={selectedVideo} onClose={() => setSelectedVideo(null)} />}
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
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const current = options.find((o) => o.value === value);

  return (
    <div ref={ref} className="relative">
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

// ── Small UI ────────────────────────────────────────────────────────────────

function VideoSkeletonGrid() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {Array.from({ length: 12 }).map((_, i) => (
        <div key={i} className="rounded-2xl bg-indigo-100/60 dark:bg-white/5 animate-pulse" style={{ aspectRatio: "16/9" }} />
      ))}
    </div>
  );
}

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
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
      className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`}>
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
