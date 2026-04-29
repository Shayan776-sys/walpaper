"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { OrientationFilter, SizeFilter, ColorFilter } from "@/types/wallpaper";

export interface WallpaperFilters {
  orientation: OrientationFilter;
  size: SizeFilter;
  color: ColorFilter;
  color2: ColorFilter;
}

export const DEFAULT_WALLPAPER_FILTERS: WallpaperFilters = {
  orientation: "all",
  size: "all",
  color: "all",
  color2: "all",
};

interface Props {
  open: boolean;
  filters: WallpaperFilters;
  onChange: (f: WallpaperFilters) => void;
  onClose: () => void;
}

const ORIENTATIONS: { value: OrientationFilter; label: string }[] = [
  { value: "all",       label: "Any" },
  { value: "landscape", label: "Horizontal" },
  { value: "portrait",  label: "Vertical" },
  { value: "square",    label: "Square" },
];

const SIZES: { value: SizeFilter; label: string; sub: string }[] = [
  { value: "all",    label: "Any",    sub: "" },
  { value: "large",  label: "Large",  sub: "≥ 2560px" },
  { value: "medium", label: "Medium", sub: "≥ 1920px" },
  { value: "small",  label: "Small",  sub: "≥ 1280px" },
];

const SWATCHES: { value: ColorFilter; hex: string; label: string; light?: boolean }[] = [
  { value: "red",       hex: "#ef4444", label: "Red" },
  { value: "orange",    hex: "#f97316", label: "Orange" },
  { value: "yellow",    hex: "#eab308", label: "Yellow",  light: true },
  { value: "green",     hex: "#22c55e", label: "Green" },
  { value: "turquoise", hex: "#14b8a6", label: "Teal" },
  { value: "blue",      hex: "#3b82f6", label: "Blue" },
  { value: "violet",    hex: "#8b5cf6", label: "Violet" },
  { value: "pink",      hex: "#ec4899", label: "Pink" },
  { value: "brown",     hex: "#92400e", label: "Brown" },
  { value: "black",     hex: "#111111", label: "Black" },
  { value: "gray",      hex: "#94a3b8", label: "Gray" },
  { value: "white",     hex: "#f1f5f9", label: "White",  light: true },
];

function colorToHex(c: ColorFilter): string | null {
  if (!c || c === "all") return null;
  if (c.startsWith("#")) return c;
  return SWATCHES.find((s) => s.value === c)?.hex ?? null;
}

export default function WallpaperFilterPanel({ open, filters, onChange, onClose }: Props) {
  const [activeSlot, setActiveSlot] = useState<0 | 1>(0);
  const [hexInput,   setHexInput]   = useState("");
  const [hexPreview, setHexPreview] = useState("");

  useEffect(() => {
    const colorVal = activeSlot === 0 ? filters.color : filters.color2;
    if (colorVal !== "all" && colorVal.startsWith("#")) {
      setHexInput(colorVal);
      setHexPreview(colorVal);
    } else {
      setHexInput("");
      setHexPreview("");
    }
  }, [activeSlot, filters.color, filters.color2]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const set = <K extends keyof WallpaperFilters>(key: K, value: WallpaperFilters[K]) =>
    onChange({ ...filters, [key]: value });

  const activeCount = [
    filters.orientation !== "all" ? 1 : 0,
    filters.size !== "all" ? 1 : 0,
    filters.color !== "all" || filters.color2 !== "all" ? 1 : 0,
  ].reduce((a, b) => a + b, 0);

  const clearAll = () => {
    setHexInput(""); setHexPreview(""); setActiveSlot(0);
    onChange(DEFAULT_WALLPAPER_FILTERS);
  };

  const setSlotColor = (colorVal: ColorFilter) => {
    const isHex = colorVal.startsWith("#");
    if (!isHex) { setHexInput(""); setHexPreview(""); }
    if (activeSlot === 0) {
      onChange({ ...filters, color: colorVal });
      if (filters.color2 === "all") setActiveSlot(1);
    } else {
      onChange({ ...filters, color2: colorVal });
    }
  };

  const clearSlot = (idx: 0 | 1) => {
    setHexInput(""); setHexPreview("");
    if (idx === 0) onChange({ ...filters, color: "all" });
    else           onChange({ ...filters, color2: "all" });
    setActiveSlot(idx);
  };

  const handleHexInput = (raw: string) => {
    setHexInput(raw);
    const clean = raw.startsWith("#") ? raw : `#${raw}`;
    const valid = /^#[0-9a-fA-F]{6}$/.test(clean);
    if (valid) {
      setHexPreview(clean);
      if (activeSlot === 0) onChange({ ...filters, color: clean });
      else                  onChange({ ...filters, color2: clean });
    } else if (raw === "" || raw === "#") {
      setHexPreview("");
    }
  };

  const openNativePicker = () => {
    const input = document.createElement("input");
    input.type = "color";
    input.value = hexPreview || "#000000";
    input.addEventListener("change", () => handleHexInput(input.value));
    input.click();
  };

  const slot0Hex = colorToHex(filters.color);
  const slot1Hex = colorToHex(filters.color2);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="panel"
          initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }}
          transition={{ type: "spring", stiffness: 340, damping: 34 }}
          className="fixed top-[60px] left-0 bottom-0 z-40 w-[290px] bg-white dark:bg-[#161616] border-r border-gray-100 dark:border-white/8 shadow-2xl overflow-y-auto flex flex-col"
        >
          {/* ── Header ── */}
          <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-gray-100 dark:border-white/8">
            <div className="flex items-center gap-2.5">
              <span className="text-lg font-bold text-gray-900 dark:text-white tracking-tight">Filters</span>
              {activeCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-full bg-primary text-white text-xs font-bold">
                  {activeCount}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1">
              {activeCount > 0 && (
                <button
                  onClick={clearAll}
                  className="cursor-pointer text-xs font-medium text-gray-400 hover:text-red-500 dark:hover:text-red-400 transition-colors px-2.5 py-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-500/10"
                >
                  Clear all
                </button>
              )}
              <button
                onClick={onClose}
                className="cursor-pointer p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-white/10 text-gray-400 hover:text-gray-600 dark:hover:text-white transition-colors"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
          </div>

          {/* ── Body ── */}
          <div className="flex-1">

            {/* ── Orientation ── */}
            <FilterSection title="Orientation">
              <div className="flex flex-wrap gap-2">
                {ORIENTATIONS.map((o) => {
                  const active = filters.orientation === o.value;
                  return (
                    <button
                      key={o.value}
                      onClick={() => set("orientation", o.value)}
                      className={`cursor-pointer flex items-center gap-2 pl-2.5 pr-3.5 py-2 rounded-full border text-sm font-medium transition-all select-none ${
                        active
                          ? "bg-gray-900 dark:bg-white border-gray-900 dark:border-white text-white dark:text-gray-900 shadow-sm"
                          : "border-gray-200 dark:border-white/15 text-gray-600 dark:text-gray-300 hover:border-gray-400 dark:hover:border-white/40 hover:bg-gray-50 dark:hover:bg-white/5"
                      }`}
                    >
                      <OrientationIcon type={o.value} active={active} />
                      {o.label}
                    </button>
                  );
                })}
              </div>
            </FilterSection>

            {/* ── Size ── */}
            <FilterSection title="Size">
              <div className="flex flex-col gap-2">
                {SIZES.map((s) => {
                  const active = filters.size === s.value;
                  return (
                    <button
                      key={s.value}
                      onClick={() => set("size", s.value)}
                      className={`cursor-pointer flex items-center justify-between px-4 py-2.5 rounded-xl border text-sm font-medium transition-all select-none ${
                        active
                          ? "bg-gray-900 dark:bg-white border-gray-900 dark:border-white text-white dark:text-gray-900 shadow-sm"
                          : "border-gray-200 dark:border-white/15 text-gray-700 dark:text-gray-300 hover:border-gray-400 dark:hover:border-white/40 hover:bg-gray-50 dark:hover:bg-white/5"
                      }`}
                    >
                      <span>{s.label}</span>
                      {s.sub && (
                        <span className={`text-xs font-normal ${active ? "text-white/60 dark:text-gray-900/60" : "text-gray-400 dark:text-gray-500"}`}>
                          {s.sub}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </FilterSection>

            {/* ── Color ── */}
            <FilterSection title="Color">

              {/* Color slot cards */}
              <div className="flex gap-3 mb-4">
                {([0, 1] as const).map((idx) => {
                  const hex    = idx === 0 ? slot0Hex : slot1Hex;
                  const isEmpty = !hex;
                  const isActive = activeSlot === idx;
                  const label = `Color ${idx + 1}`;
                  return (
                    <div key={idx} className="flex-1 flex flex-col gap-1.5">
                      <div className="flex items-center justify-between">
                        <span className={`text-xs font-bold uppercase tracking-wider ${isActive ? "text-primary" : "text-gray-400 dark:text-gray-500"}`}>
                          {label}
                        </span>
                        {!isEmpty && (
                          <button
                            onClick={() => clearSlot(idx)}
                            className="cursor-pointer text-[10px] font-medium text-gray-400 hover:text-red-500 transition-colors"
                          >
                            ✕
                          </button>
                        )}
                      </div>

                      <button
                        onClick={() => setActiveSlot(idx)}
                        className={`cursor-pointer relative h-14 w-full rounded-xl border-2 transition-all flex flex-col items-center justify-center gap-1 overflow-hidden ${
                          isActive
                            ? "border-primary shadow-[0_0_0_3px_rgba(5,160,129,0.18)]"
                            : isEmpty
                            ? "border-gray-200 dark:border-white/15 hover:border-gray-300 dark:hover:border-white/30"
                            : "border-gray-300 dark:border-white/25 hover:border-gray-400"
                        }`}
                        style={!isEmpty ? { backgroundColor: hex } : {}}
                      >
                        {isEmpty ? (
                          <>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-300 dark:text-gray-600">
                              <circle cx="12" cy="12" r="9" /><line x1="12" y1="8" x2="12" y2="16" /><line x1="8" y1="12" x2="16" y2="12" />
                            </svg>
                            <span className="text-[10px] font-medium text-gray-400 dark:text-gray-500 select-none">
                              {idx === 0 ? "Pick Color" : "Add Color"}
                            </span>
                          </>
                        ) : (
                          <span
                            className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-md select-none"
                            style={{ background: "rgba(0,0,0,0.38)", color: "#fff" }}
                          >
                            {hex.toUpperCase()}
                          </span>
                        )}
                        {isActive && (
                          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-primary" />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Gradient preview strip */}
              {slot0Hex && slot1Hex && (
                <div className="mb-4">
                  <div
                    className="h-7 rounded-xl border border-gray-200 dark:border-white/10 shadow-inner"
                    style={{ background: `linear-gradient(to right, ${slot0Hex}, ${slot1Hex})` }}
                  />
                  <p className="text-[10px] text-gray-400 text-center mt-1.5 font-medium">Color combination preview</p>
                </div>
              )}

              {/* Hex input + eyedropper */}
              <div className="flex gap-2 mb-4">
                <div className="flex-1 flex items-center gap-2.5 border border-gray-200 dark:border-white/15 rounded-xl px-3 py-2.5 bg-gray-50 dark:bg-white/5 focus-within:border-primary focus-within:bg-white dark:focus-within:bg-white/8 transition-all">
                  <div
                    className="w-5 h-5 rounded-lg border border-gray-200 dark:border-white/20 flex-shrink-0 transition-all"
                    style={{ backgroundColor: hexPreview || "transparent" }}
                  />
                  <input
                    type="text"
                    placeholder={`Hex — slot ${activeSlot + 1}`}
                    value={hexInput}
                    onChange={(e) => handleHexInput(e.target.value)}
                    maxLength={7}
                    className="flex-1 text-sm bg-transparent outline-none text-gray-700 dark:text-gray-200 placeholder-gray-400 dark:placeholder-gray-600 min-w-0 font-mono"
                  />
                </div>
                <button
                  onClick={openNativePicker}
                  title="Open color picker"
                  className="cursor-pointer w-10 h-10 flex items-center justify-center border border-gray-200 dark:border-white/15 rounded-xl bg-gray-50 dark:bg-white/5 hover:border-primary hover:text-primary hover:bg-primary/5 transition-all text-gray-500 dark:text-gray-400"
                >
                  <EyedropperIcon />
                </button>
              </div>

              {/* Swatch grid */}
              <div className="grid grid-cols-6 gap-2">
                {/* Rainbow "Any" swatch */}
                <button
                  onClick={() => clearSlot(activeSlot)}
                  title="Any color"
                  className={`cursor-pointer w-8 h-8 rounded-full border-2 transition-all hover:scale-110 flex items-center justify-center ${
                    filters.color === "all" && filters.color2 === "all"
                      ? "border-gray-900 dark:border-white ring-2 ring-offset-1 ring-gray-400/40 scale-110"
                      : "border-transparent hover:border-white/60"
                  }`}
                  style={{ background: "conic-gradient(red, yellow, lime, aqua, blue, magenta, red)" }}
                >
                  {filters.color === "all" && filters.color2 === "all" && (
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                </button>

                {SWATCHES.map((c) => {
                  const inSlot0 = filters.color === c.value;
                  const inSlot1 = filters.color2 === c.value;
                  const anyActive = inSlot0 || inSlot1;
                  return (
                    <button
                      key={c.value}
                      onClick={() => setSlotColor(c.value)}
                      title={c.label}
                      className={`cursor-pointer relative w-8 h-8 rounded-full border-2 transition-all hover:scale-110 flex items-center justify-center ${
                        anyActive
                          ? "border-gray-900 dark:border-white ring-2 ring-offset-1 ring-gray-400/40 scale-110"
                          : "border-transparent hover:border-white/50 hover:scale-110"
                      }`}
                      style={{ backgroundColor: c.hex }}
                    >
                      {inSlot0 && !inSlot1 && (
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke={c.light ? "#111" : "white"} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      )}
                      {inSlot1 && !inSlot0 && (
                        <span className="w-2.5 h-2.5 rounded-full border border-white/60" style={{ backgroundColor: c.light ? "#111" : "white" }} />
                      )}
                      {inSlot0 && inSlot1 && (
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke={c.light ? "#111" : "white"} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Slot hint */}
              <div className="mt-3 flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-primary flex-shrink-0" />
                <p className="text-xs text-gray-400 dark:text-gray-500">
                  Editing <span className="font-semibold text-gray-700 dark:text-gray-300">Color {activeSlot + 1}</span>
                  {" — "}click a swatch or type hex
                </p>
              </div>
            </FilterSection>

          </div>

          {/* ── Footer ── */}
          <div className="px-5 py-4 border-t border-gray-100 dark:border-white/8">
            <button
              onClick={onClose}
              className="cursor-pointer w-full py-3 rounded-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 font-bold text-sm hover:opacity-90 active:scale-[0.98] transition-all"
            >
              Show Results
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ── FilterSection ─────────────────────────────────────────────────────────────

function FilterSection({ title, children }: { title: string; children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  return (
    <div className="border-b border-gray-100 dark:border-white/5">
      <button
        onClick={() => setCollapsed((v) => !v)}
        className="cursor-pointer w-full flex items-center justify-between px-5 py-4 hover:bg-gray-50 dark:hover:bg-white/3 transition-colors"
      >
        <span className="text-base font-bold text-gray-900 dark:text-white tracking-tight">{title}</span>
        <svg
          width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
          className={`text-gray-400 transition-transform duration-200 ${collapsed ? "rotate-180" : ""}`}
        >
          <polyline points="18 15 12 9 6 15" />
        </svg>
      </button>
      {!collapsed && <div className="px-5 pb-5">{children}</div>}
    </div>
  );
}

// ── Icons ─────────────────────────────────────────────────────────────────────

function OrientationIcon({ type, active }: { type: OrientationFilter; active: boolean }) {
  const cls = `flex-shrink-0 transition-colors ${active ? "text-white dark:text-gray-900" : "text-gray-400"}`;
  if (type === "all") return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={cls}>
      <circle cx="12" cy="12" r="9" />
    </svg>
  );
  if (type === "landscape") return (
    <svg width="16" height="11" viewBox="0 0 24 17" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={cls}>
      <rect x="1" y="1" width="22" height="15" rx="2.5" />
    </svg>
  );
  if (type === "portrait") return (
    <svg width="11" height="15" viewBox="0 0 17 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={cls}>
      <rect x="1" y="1" width="15" height="22" rx="2.5" />
    </svg>
  );
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={cls}>
      <rect x="2" y="2" width="20" height="20" rx="2.5" />
    </svg>
  );
}

function EyedropperIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m2 22 1-1h3l9-9" />
      <path d="M3 21v-3l9-9" />
      <path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8Z" />
    </svg>
  );
}
