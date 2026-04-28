"use client";

import { motion } from "framer-motion";
import { SourceFilter, OrientationFilter, SOURCE_LABELS } from "@/types/wallpaper";

const CATEGORIES = [
  { id: "wallpaper", label: "Trending", icon: "🔥" },
  { id: "nature", label: "Nature", icon: "🌿" },
  { id: "cars", label: "Cars", icon: "🚗" },
  { id: "anime", label: "Anime", icon: "🎌" },
  { id: "technology", label: "Tech", icon: "💻" },
  { id: "space", label: "Space", icon: "🚀" },
  { id: "architecture", label: "Architecture", icon: "🏛️" },
  { id: "abstract", label: "Abstract", icon: "🎨" },
  { id: "mountains", label: "Mountains", icon: "⛰️" },
  { id: "ocean", label: "Ocean", icon: "🌊" },
  { id: "city", label: "City", icon: "🏙️" },
  { id: "animals", label: "Animals", icon: "🐾" },
];

const SOURCES: { value: SourceFilter; label: string; sub: string; color: string }[] = [
  { value: "all", label: "All Sources", sub: "Vivid + Artisan", color: "bg-primary" },
  { value: "pexels", label: SOURCE_LABELS.pexels, sub: "Vivid Collection", color: "bg-violet-500" },
  { value: "unsplash", label: SOURCE_LABELS.unsplash, sub: "Artisan Collection", color: "bg-secondary" },
];

const ORIENTATIONS: { value: OrientationFilter; label: string; icon: string; desc: string }[] = [
  { value: "landscape", label: "Desktop", icon: "🖥️", desc: "16:9 widescreen" },
  { value: "portrait", label: "Mobile", icon: "📱", desc: "9:16 vertical" },
  { value: "all", label: "All", icon: "⊞", desc: "Any aspect ratio" },
];

interface SidebarProps {
  activeCategory: string;
  onCategoryClick: (id: string) => void;
  source: SourceFilter;
  onSourceChange: (s: SourceFilter) => void;
  orientation: OrientationFilter;
  onOrientationChange: (o: OrientationFilter) => void;
}

export default function Sidebar({
  activeCategory,
  onCategoryClick,
  source,
  onSourceChange,
  orientation,
  onOrientationChange,
}: SidebarProps) {
  return (
    <div className="flex flex-col gap-6">
      {/* Source */}
      <section>
        <h3 className="text-xs font-semibold uppercase tracking-widest text-indigo-400 dark:text-slate-400 mb-3 px-1">
          Source
        </h3>
        <div className="flex flex-col gap-1.5">
          {SOURCES.map(({ value, label, sub, color }) => {
            const active = source === value;
            return (
              <motion.button
                key={value}
                whileHover={{ x: 3 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => onSourceChange(value)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all w-full ${
                  active
                    ? "bg-primary/15 border border-primary/30 text-primary"
                    : "hover:bg-indigo-50 dark:hover:bg-white/5 text-slate-600 dark:text-slate-300 border border-transparent"
                }`}
              >
                <span className={`w-2 h-2 rounded-full flex-shrink-0 ${active ? color : "bg-slate-300 dark:bg-slate-600"}`} />
                <div className="min-w-0">
                  <p className="font-semibold text-sm leading-none mb-0.5">{label}</p>
                  <p className="text-xs text-slate-400 truncate">{sub}</p>
                </div>
                {active && (
                  <span className="ml-auto">
                    <CheckIcon />
                  </span>
                )}
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* Type / Orientation */}
      <section>
        <h3 className="text-xs font-semibold uppercase tracking-widest text-indigo-400 dark:text-slate-400 mb-3 px-1">
          Type
        </h3>
        <div className="flex flex-col gap-1.5">
          {ORIENTATIONS.map(({ value, label, icon, desc }) => {
            const active = orientation === value;
            return (
              <motion.button
                key={value}
                whileHover={{ x: 3 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => onOrientationChange(value)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all w-full ${
                  active
                    ? "bg-secondary/10 border border-secondary/30 text-secondary"
                    : "hover:bg-indigo-50 dark:hover:bg-white/5 text-slate-600 dark:text-slate-300 border border-transparent"
                }`}
              >
                <span className="text-base w-5 text-center flex-shrink-0">{icon}</span>
                <div className="min-w-0">
                  <p className="font-semibold text-sm leading-none mb-0.5">{label}</p>
                  <p className="text-xs text-slate-400">{desc}</p>
                </div>
                {active && (
                  <span className="ml-auto text-secondary">
                    <CheckIcon />
                  </span>
                )}
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* Divider */}
      <div className="h-px bg-indigo-100 dark:bg-white/5" />

      {/* Categories */}
      <section>
        <h3 className="text-xs font-semibold uppercase tracking-widest text-indigo-400 dark:text-slate-400 mb-3 px-1">
          Categories
        </h3>
        <div className="flex flex-col gap-0.5">
          {CATEGORIES.map(({ id, label, icon }) => {
            const active = activeCategory === id;
            return (
              <motion.button
                key={id}
                whileHover={{ x: 3 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => onCategoryClick(id)}
                className={`flex items-center gap-3 px-3 py-2 rounded-xl text-left transition-all w-full text-sm ${
                  active
                    ? "bg-primary/15 border border-primary/30 text-primary font-semibold"
                    : "hover:bg-indigo-50 dark:hover:bg-white/5 text-slate-600 dark:text-slate-300 border border-transparent font-medium"
                }`}
              >
                <span className="w-5 text-center">{icon}</span>
                <span>{label}</span>
                {active && (
                  <span className="ml-auto">
                    <CheckIcon />
                  </span>
                )}
              </motion.button>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}
