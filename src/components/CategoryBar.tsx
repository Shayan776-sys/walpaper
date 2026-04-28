"use client";

import { useRef } from "react";
import { motion } from "framer-motion";

interface Category {
  id: string;
  label: string;
  icon: string;
}

interface CategoryBarProps {
  categories: Category[];
  activeCategory: string;
  onCategoryClick: (id: string) => void;
}

export default function CategoryBar({ categories, activeCategory, onCategoryClick }: CategoryBarProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  return (
    <div className="relative mb-8">
      <div
        ref={scrollRef}
        className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {categories.map((cat, i) => {
          const isActive = activeCategory === cat.id;
          return (
            <motion.button
              key={cat.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => onCategoryClick(cat.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-full font-medium text-sm whitespace-nowrap transition-all duration-200 border ${
                isActive
                  ? "bg-primary text-white border-primary shadow-lg shadow-primary/25"
                  : "bg-slate-100 dark:bg-card text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10 hover:border-primary/50 hover:text-primary"
              }`}
            >
              <span>{cat.icon}</span>
              <span>{cat.label}</span>
            </motion.button>
          );
        })}
      </div>
      {/* Fade edges */}
      <div className="absolute right-0 top-0 h-full w-8 bg-gradient-to-l from-slate-50 dark:from-navy to-transparent pointer-events-none" />
    </div>
  );
}
