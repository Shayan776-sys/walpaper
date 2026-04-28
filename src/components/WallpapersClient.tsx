"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";
import WallpaperGrid from "@/components/WallpaperGrid";
import WallpaperModal from "@/components/WallpaperModal";
import SkeletonGrid from "@/components/SkeletonGrid";
import { WallpaperPhoto, WallpaperResponse, SourceFilter, OrientationFilter } from "@/types/wallpaper";

interface Props {
  initialPhotos: WallpaperPhoto[];
  initialHasMore: boolean;
}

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
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Per-source page cursors — page 1 was already loaded by SSR
  const pexelsPageRef = useRef(1);
  const unsplashPageRef = useRef(1);
  // Per-source hasMore flags — initialised optimistically; corrected on first client fetch
  const pexelsHasMoreRef = useRef(initialHasMore);
  const unsplashHasMoreRef = useRef(initialHasMore);

  const sentinelRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Stable snapshot of volatile state — prevents stale closures in callbacks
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

  const fetchWallpapers = useCallback(
    async (
      q: string,
      pexPage: number,
      unPage: number,
      append: boolean,
      src: SourceFilter,
      orient: OrientationFilter
    ) => {
      if (!append) {
        abortRef.current?.abort();
        abortRef.current = new AbortController();
      }
      const signal = abortRef.current?.signal;

      if (append) setLoadingMore(true);
      else { setLoading(true); setError(null); }

      try {
        // Build URL: send per-source pages so the backend can paginate each independently
        const params = new URLSearchParams({
          query: q,
          per_page: "80",
          source: src,
          orientation: orient,
        });
        if (src === "pexels" || src === "all") params.set("pexelsPage", String(pexPage));
        if (src === "unsplash" || src === "all") params.set("unsplashPage", String(unPage));

        const res = await fetch(`/api/wallpapers?${params}`, { signal });
        if (!res.ok) throw new Error("Failed to fetch");
        const data: WallpaperResponse = await res.json();

        // Update per-source cursors from the response flags
        pexelsHasMoreRef.current = data.pexelsHasMore;
        unsplashHasMoreRef.current = data.unsplashHasMore;

        if (append) setPhotos((prev) => [...prev, ...data.photos]);
        else setPhotos(data.photos);

        const combined = data.pexelsHasMore || data.unsplashHasMore;
        setHasMore(combined);
        metaRef.current.hasMore = combined;
        metaRef.current.loadingMore = false;
        metaRef.current.loading = false;
        setLoading(false);
        setLoadingMore(false);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        setError("Failed to load wallpapers. Please try again.");
        metaRef.current.loadingMore = false;
        metaRef.current.loading = false;
        setLoading(false);
        setLoadingMore(false);
      }
    },
    []
  );

  // Re-fetch from scratch when query / source / orientation changes
  const isFirstMount = useRef(true);
  useEffect(() => {
    if (isFirstMount.current) { isFirstMount.current = false; return; }

    abortRef.current?.abort();

    // Reset per-source cursors
    pexelsPageRef.current = 1;
    unsplashPageRef.current = 1;
    pexelsHasMoreRef.current = true;
    unsplashHasMoreRef.current = true;

    setPhotos([]);
    setHasMore(true);
    setLoadingMore(false);
    metaRef.current = {
      ...metaRef.current,
      hasMore: true,
      loadingMore: false,
      loading: false,
      query,
      source,
      orientation,
    };

    fetchWallpapers(query, 1, 1, false, source, orientation);
  }, [query, source, orientation, fetchWallpapers]);

  // Load the next batch — increments only sources that still have data
  const loadNextPage = useCallback(() => {
    const m = metaRef.current;
    if (!m.hasMore || m.loadingMore || m.loading) return;

    // Advance each source's page independently; send 0 to skip an exhausted source
    const nextPexels = pexelsHasMoreRef.current ? pexelsPageRef.current + 1 : 0;
    const nextUnsplash = unsplashHasMoreRef.current ? unsplashPageRef.current + 1 : 0;

    if (pexelsHasMoreRef.current) pexelsPageRef.current = nextPexels;
    if (unsplashHasMoreRef.current) unsplashPageRef.current = nextUnsplash;

    metaRef.current.loadingMore = true;
    fetchWallpapers(m.query, nextPexels, nextUnsplash, true, m.source, m.orientation);
  }, [fetchWallpapers]);

  // Stable IntersectionObserver — never recreated
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      (entries) => { if (entries[0].isIntersecting) loadNextPage(); },
      { rootMargin: "2000px" }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loadNextPage]);

  // Preload page 2 once on mount so there's a buffer before the user scrolls
  const preloaded = useRef(false);
  useEffect(() => {
    if (!loading && !loadingMore && !preloaded.current) {
      preloaded.current = true;
      loadNextPage();
    }
  }, [loading, loadingMore, loadNextPage]);

  const handleCategoryClick = (categoryId: string) => {
    const mapped = categoryId === "wallpaper" ? "wallpaper HD desktop" : categoryId;
    setActiveCategory(categoryId);
    setQuery(mapped);
    setSearchInput("");
    setMobileSidebarOpen(false);
  };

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

  const sidebarProps = {
    activeCategory,
    onCategoryClick: handleCategoryClick,
    source,
    onSourceChange: (s: SourceFilter) => { setSource(s); setMobileSidebarOpen(false); },
    orientation,
    onOrientationChange: (o: OrientationFilter) => { setOrientation(o); setMobileSidebarOpen(false); },
  };

  return (
    <div className="min-h-screen bg-[#f0eeff] dark:bg-navy transition-colors duration-300">
      <Navbar searchInput={searchInput} onSearchChange={setSearchInput} onSearchSubmit={handleSearchSubmit} onSearchClear={handleSearchClear} />

      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex gap-6 py-8">

          {/* Desktop sidebar */}
          <aside className="hidden lg:block w-56 xl:w-60 flex-shrink-0">
            <div className="sticky top-20 max-h-[calc(100vh-5rem)] overflow-y-auto pr-1 pb-8">
              <div className="bg-white dark:bg-card/60 border border-indigo-100 dark:border-white/5 rounded-2xl p-4 shadow-sm shadow-indigo-100/60 dark:shadow-none">
                <Sidebar {...sidebarProps} />
              </div>
            </div>
          </aside>

          {/* Main content */}
          <main className="flex-1 min-w-0">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="mb-6">
              <div className="flex items-center justify-between flex-wrap gap-3 mb-3">
                <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                  <span className="bg-gradient-to-r from-primary via-violet-400 to-secondary bg-clip-text text-transparent">
                    Discover Wallpapers
                  </span>
                </h1>
                <motion.button
                  whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                  onClick={() => setMobileSidebarOpen(true)}
                  className="lg:hidden flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-semibold"
                >
                  <FilterIcon /> Filters
                </motion.button>
              </div>

              {/* Active filter pills */}
              <div className="flex flex-wrap gap-2">
                {orientation !== "all" && <FilterPill label={orientation === "landscape" ? "🖥️ Desktop" : "📱 Mobile"} onRemove={() => setOrientation("all")} />}
                {source !== "all" && <FilterPill label={source === "pexels" ? "Vivid" : "Artisan"} onRemove={() => setSource("all")} />}
                {activeCategory === "" && query !== "wallpaper HD desktop" && <FilterPill label={`"${query}"`} onRemove={() => handleCategoryClick("wallpaper")} />}
                {photos.length > 0 && !loading && (
                  <span className="text-slate-400 text-xs self-center ml-1">{photos.length.toLocaleString()} loaded</span>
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
                  <button onClick={() => fetchWallpapers(query, 1, 1, false, source, orientation)} className="mt-4 px-6 py-2 rounded-full bg-primary text-white font-medium hover:bg-primary-hover transition-colors">
                    Try Again
                  </button>
                </motion.div>
              ) : (
                <motion.div key={`grid-${query}-${source}-${orientation}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
                  <WallpaperGrid photos={photos} onPhotoClick={setSelectedPhoto} />
                  <div ref={sentinelRef} className="py-8 flex flex-col items-center gap-3">
                    {loadingMore && (
                      <div className="flex items-center gap-3 text-slate-400 text-sm">
                        <SpinnerIcon /> Loading more wallpapers…
                      </div>
                    )}
                    {!hasMore && photos.length > 0 && (
                      <p className="text-slate-400 text-sm">You&apos;ve seen all wallpapers ✨</p>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </main>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-indigo-100 dark:border-white/5">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3">
          <span className="text-xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">WallVerse</span>
          <p className="text-slate-400 text-sm">
            Photos by{" "}
            <a href="https://www.pexels.com" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Pexels</a>
            {" & "}
            <a href="https://unsplash.com" target="_blank" rel="noopener noreferrer" className="text-secondary hover:underline">Unsplash</a>
          </p>
        </div>
      </footer>

      {/* Mobile sidebar */}
      <AnimatePresence>
        {mobileSidebarOpen && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden" onClick={() => setMobileSidebarOpen(false)} />
            <motion.div initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }} transition={{ type: "spring", damping: 28, stiffness: 300 }} className="fixed left-0 top-0 bottom-0 z-50 w-72 bg-white dark:bg-card shadow-2xl shadow-indigo-200/50 dark:shadow-none overflow-y-auto lg:hidden">
              <div className="flex items-center justify-between p-5 border-b border-indigo-100 dark:border-white/5">
                <span className="font-bold text-lg text-gray-900 dark:text-white">Filters</span>
                <button onClick={() => setMobileSidebarOpen(false)} className="p-1.5 rounded-lg hover:bg-indigo-50 dark:hover:bg-white/10 text-indigo-400 dark:text-slate-500 transition-colors"><CloseIcon /></button>
              </div>
              <div className="p-5"><Sidebar {...sidebarProps} /></div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selectedPhoto && <WallpaperModal photo={selectedPhoto} onClose={() => setSelectedPhoto(null)} />}
      </AnimatePresence>
    </div>
  );
}

function FilterPill({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-semibold">
      {label}<button onClick={onRemove} className="hover:text-red-400 transition-colors">✕</button>
    </span>
  );
}

function FilterIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="4" y1="6" x2="20" y2="6" /><line x1="8" y1="12" x2="16" y2="12" /><line x1="11" y1="18" x2="13" y2="18" /></svg>;
}

function CloseIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>;
}

function SpinnerIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="animate-spin"><path d="M21 12a9 9 0 1 1-6.219-8.56" /></svg>;
}
