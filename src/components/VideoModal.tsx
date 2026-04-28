"use client";

import { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { VideoItem, VIDEO_SOURCE_LABELS } from "@/types/video";

interface VideoModalProps {
  video: VideoItem;
  onClose: () => void;
}

export default function VideoModal({ video, onClose }: VideoModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  // Best file for full modal: prefer HD (≤1920px) — avoid loading UHD in browser player
  const modalFile =
    video.videoFiles.find((f) => f.width <= 1920 && (f.quality === "hd" || f.quality === "uhd")) ??
    video.videoFiles[0];

  // Keyboard close
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Lock body scroll
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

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
          className="relative w-full max-w-5xl bg-[#0f172a] rounded-2xl overflow-hidden shadow-2xl"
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
          <div className="bg-black">
            <video
              ref={videoRef}
              src={modalFile?.url}
              controls
              autoPlay
              muted
              loop
              playsInline
              className="w-full max-h-[70vh] object-contain"
              style={{ background: "#000" }}
            />
          </div>

          {/* Info panel */}
          <div className="p-5">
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

              <div className="flex gap-2 flex-shrink-0">
                <button
                  onClick={handleDownload}
                  className="flex items-center gap-2 px-4 py-2 rounded-full bg-primary text-white text-sm font-semibold hover:bg-primary-hover transition-colors"
                >
                  <DownloadIcon /> Download
                </button>
              </div>
            </div>

            {/* Tags */}
            {video.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-4">
                {video.tags.slice(0, 12).map((tag) => (
                  <span
                    key={tag}
                    className="px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-slate-300 text-xs"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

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
