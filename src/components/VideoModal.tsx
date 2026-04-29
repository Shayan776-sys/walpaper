"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { VideoItem, VIDEO_SOURCE_LABELS } from "@/types/video";

interface VideoModalProps {
  video: VideoItem;
  onClose: () => void;
  onOpen: (v: VideoItem) => void;
}

export default function VideoModal({ video, onClose, onOpen }: VideoModalProps) {
  const videoRef      = useRef<HTMLVideoElement>(null);
  const scrollBodyRef = useRef<HTMLDivElement>(null);
  const sentinelRef   = useRef<HTMLDivElement>(null);

  const [relatedVideos,  setRelatedVideos]  = useState<VideoItem[]>([]);
  const [relatedLoading, setRelatedLoading] = useState(false);
  const [relatedHasMore, setRelatedHasMore] = useState(false);
  const [activeTag,      setActiveTag]      = useState<string>("");

  // Refs to avoid stale closures inside IntersectionObserver
  const metaRef  = useRef({ tag: "", page: 1, hasMore: false, loading: false, videoId: "" });
  const seenIds  = useRef<Set<string>>(new Set());

  const modalFile =
    video.videoFiles.find((f) => f.width <= 1920 && (f.quality === "hd" || f.quality === "uhd")) ??
    video.videoFiles[0];

  // ── Core fetch (reads from metaRef to stay fresh) ──────────────────────────

  const loadRelated = useCallback(async () => {
    const m = metaRef.current;
    if (!m.tag || m.loading) return;
    m.loading = true;
    setRelatedLoading(true);

    try {
      const params = new URLSearchParams({
        query: m.tag, page: m.page.toString(), per_page: "12",
        source: "all", orientation: "all",
      });
      const res = await fetch(`/api/videos?${params}`);
      if (!res.ok) return;

      const data = await res.json();
      const fresh = (data.videos as VideoItem[]).filter(
        (v) => v.id !== m.videoId && !seenIds.current.has(v.id)
      );
      fresh.forEach((v) => seenIds.current.add(v.id));

      if (m.page === 1) setRelatedVideos(fresh);
      else              setRelatedVideos((prev) => [...prev, ...fresh]);

      const more = (data.hasMore as boolean) && fresh.length > 0;
      m.hasMore = more;
      setRelatedHasMore(more);
    } finally {
      m.loading = false;
      setRelatedLoading(false);
    }
  }, []);

  // ── Reset on video / first tag change ─────────────────────────────────────

  useEffect(() => {
    const tag = video.tags[0] ?? "";
    setActiveTag(tag);
    setRelatedVideos([]);
    setRelatedHasMore(false);
    seenIds.current   = new Set([video.id]);
    metaRef.current   = { tag, page: 1, hasMore: false, loading: false, videoId: video.id };
    loadRelated();

    // Scroll back to top when video changes
    if (scrollBodyRef.current) scrollBodyRef.current.scrollTop = 0;
  }, [video.id, video.tags, loadRelated]);

  // ── IntersectionObserver for infinite scroll inside modal ─────────────────

  useEffect(() => {
    const sentinel = sentinelRef.current;
    const scrollEl = scrollBodyRef.current;
    if (!sentinel || !scrollEl) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && metaRef.current.hasMore && !metaRef.current.loading) {
          metaRef.current.page += 1;
          loadRelated();
        }
      },
      { root: scrollEl, rootMargin: "400px", threshold: 0 }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loadRelated]);

  // ── Tag click — reset related list ────────────────────────────────────────

  const handleTagClick = (tag: string) => {
    setActiveTag(tag);
    setRelatedVideos([]);
    setRelatedHasMore(false);
    seenIds.current = new Set([video.id]);
    metaRef.current = { tag, page: 1, hasMore: false, loading: false, videoId: video.id };
    if (scrollBodyRef.current) scrollBodyRef.current.scrollTop = 0;
    loadRelated();
  };

  // ── Global key + scroll lock ───────────────────────────────────────────────

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const handleDownload = () => {
    const best = video.videoFiles[0];
    if (!best) return;
    const a = document.createElement("a");
    a.href = best.url;
    a.download = `wallverse-${video.id}.mp4`;
    a.target = "_blank";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="relative w-full max-w-5xl max-h-[92vh] bg-[#0f172a] rounded-2xl overflow-hidden shadow-2xl flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Close */}
          <button
            onClick={onClose}
            className="absolute top-3 right-3 z-10 p-2 rounded-full bg-black/50 backdrop-blur-md border border-white/10 text-white hover:bg-white/10 transition-colors"
            aria-label="Close"
          >
            <CloseIcon />
          </button>

          {/* Video player */}
          <div className="bg-black flex-shrink-0">
            <video
              ref={videoRef}
              src={modalFile?.url}
              controls
              autoPlay
              muted
              loop
              playsInline
              className="w-full max-h-[55vh] object-contain"
              style={{ background: "#000" }}
            />
          </div>

          {/* Scrollable body — THIS is the scroll root for IntersectionObserver */}
          <div ref={scrollBodyRef} className="overflow-y-auto flex-1">

            {/* Info row */}
            <div className="p-5 border-b border-white/5">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                  <p className="text-slate-400 text-xs mb-1">Video by</p>
                  <a
                    href={video.videographerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white font-semibold text-lg hover:text-primary transition-colors"
                  >
                    {video.videographerName}
                  </a>
                  <div className="flex items-center gap-3 mt-1 text-slate-400 text-sm">
                    <span>{VIDEO_SOURCE_LABELS[video.source]}</span>
                    <span>·</span>
                    <span>{fmt(video.duration)}</span>
                    <span>·</span>
                    <span>{video.width}×{video.height}</span>
                  </div>
                </div>
                <button
                  onClick={handleDownload}
                  className="flex items-center gap-2 px-4 py-2 rounded-full bg-primary text-white text-sm font-semibold hover:bg-primary-hover transition-colors flex-shrink-0"
                >
                  <DownloadIcon /> Download
                </button>
              </div>

              {/* Tags */}
              {video.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-4">
                  {video.tags.slice(0, 16).map((tag) => (
                    <button
                      key={tag}
                      onClick={() => handleTagClick(tag)}
                      className={`px-2.5 py-1 rounded-full text-xs font-medium transition-all ${
                        activeTag === tag
                          ? "bg-primary text-white border border-primary shadow-sm shadow-primary/30"
                          : "bg-white/5 border border-white/10 text-slate-300 hover:border-primary/50 hover:text-primary hover:bg-primary/10"
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* ── More like this — infinite scroll ───────────────────────── */}
            <div className="p-5">
              <div className="flex items-center gap-3 mb-5">
                <h3 className="text-white font-bold text-sm uppercase tracking-widest opacity-80">
                  More like this
                </h3>
                <div className="flex-1 h-px bg-white/10" />
                {activeTag && (
                  <span className="text-xs font-medium text-primary/80 italic">&quot;{activeTag}&quot;</span>
                )}
              </div>

              {/* Initial skeleton */}
              {relatedLoading && relatedVideos.length === 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="aspect-video rounded-xl bg-white/5 animate-pulse" />
                  ))}
                </div>
              )}

              {/* Related grid */}
              {relatedVideos.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {relatedVideos.map((rv) => (
                    <RelatedVideoCard key={rv.id} video={rv} onOpen={onOpen} />
                  ))}
                </div>
              )}

              {/* Load-more skeleton (appending) */}
              {relatedLoading && relatedVideos.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-3">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="aspect-video rounded-xl bg-white/5 animate-pulse" />
                  ))}
                </div>
              )}

              {/* Empty state */}
              {!relatedLoading && relatedVideos.length === 0 && activeTag && (
                <p className="text-slate-500 text-sm text-center py-8">No related videos found</p>
              )}

              {/* End of results */}
              {!relatedHasMore && relatedVideos.length > 0 && !relatedLoading && (
                <p className="text-slate-600 text-xs text-center mt-6 pb-2">
                  All related videos loaded
                </p>
              )}

              {/* Sentinel — IntersectionObserver target */}
              <div ref={sentinelRef} className="h-2 mt-2" />
            </div>

          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

// ── Related video card ────────────────────────────────────────────────────────

function RelatedVideoCard({ video, onOpen }: { video: VideoItem; onOpen: (v: VideoItem) => void }) {
  const [hovered, setHovered] = useState(false);
  const previewFile = video.videoFiles.find((f) => f.quality === "sd") ?? video.videoFiles[video.videoFiles.length - 1];

  return (
    <button
      onClick={() => onOpen(video)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="relative aspect-video rounded-xl overflow-hidden bg-black group cursor-pointer block w-full"
    >
      {hovered && previewFile ? (
        <video
          src={previewFile.url}
          autoPlay muted loop playsInline
          className="w-full h-full object-cover"
        />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={video.thumbnail} alt="" className="w-full h-full object-cover" />
      )}
      <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
        <div className="w-9 h-9 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="white">
            <polygon points="5 3 19 12 5 21 5 3" />
          </svg>
        </div>
      </div>
      {/* Duration badge */}
      <div className="absolute bottom-2 left-2 right-2 flex items-end justify-between opacity-0 group-hover:opacity-100 transition-opacity">
        <span className="text-[10px] text-white/90 bg-black/60 rounded px-1.5 py-0.5 font-medium">
          {Math.floor(video.duration / 60)}:{String(video.duration % 60).padStart(2, "0")}
        </span>
        <span className="text-[10px] text-white/70 bg-black/60 rounded px-1.5 py-0.5 truncate max-w-[60%] text-right">
          {video.videographerName}
        </span>
      </div>
    </button>
  );
}

// ── Icons ─────────────────────────────────────────────────────────────────────

function CloseIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
}
