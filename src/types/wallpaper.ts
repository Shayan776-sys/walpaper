export interface WallpaperUrls {
  original: string;
  large: string;
  medium: string;
  small: string;
  thumb: string;
  desktop: string; // 1920×1080 optimized
}

export interface WallpaperPhoto {
  id: string;
  source: "pexels" | "unsplash";
  width: number;
  height: number;
  photographerName: string;
  photographerUrl: string;
  avgColor: string;
  alt: string;
  urls: WallpaperUrls;
  pageUrl: string;
}

export interface WallpaperResponse {
  photos: WallpaperPhoto[];
  totalResults: number;
  hasMore: boolean;
  page: number;
  pexelsHasMore: boolean;
  unsplashHasMore: boolean;
}

export type SourceFilter = "all" | "pexels" | "unsplash";
export type OrientationFilter = "all" | "landscape" | "portrait";

export const SOURCE_LABELS: Record<"pexels" | "unsplash", string> = {
  pexels: "Vivid",
  unsplash: "Artisan",
};
