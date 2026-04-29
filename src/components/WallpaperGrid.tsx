"use client";

import { memo } from "react";
import { WallpaperPhoto } from "@/types/wallpaper";
import WallpaperCard from "./WallpaperCard";

interface WallpaperGridProps {
  photos: WallpaperPhoto[];
  onPhotoClick: (photo: WallpaperPhoto) => void;
}

function WallpaperGrid({ photos, onPhotoClick }: WallpaperGridProps) {
  if (photos.length === 0) {
    return (
      <div className="text-center py-24 text-slate-400">
        <p className="text-5xl mb-4">🖼️</p>
        <p className="text-xl font-semibold">No wallpapers found</p>
        <p className="text-sm mt-2">Try a different search term or category</p>
      </div>
    );
  }

  return (
    <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-1">
      {photos.map((photo, index) => (
        <div key={`${photo.id}-${index}`} className="break-inside-avoid mb-1">
          <WallpaperCard photo={photo} onClick={onPhotoClick} />
        </div>
      ))}
    </div>
  );
}

export default memo(WallpaperGrid);
