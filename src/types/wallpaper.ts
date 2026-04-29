export interface WallpaperUrls {
  original: string;
  large: string;
  medium: string;
  small: string;
  thumb: string;
  desktop: string;
}

export type WallpaperSource = "pexels" | "unsplash" | "wallhaven" | "openverse";

export interface WallpaperPhoto {
  id: string;
  source: WallpaperSource;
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
  hasMorePerSource: Partial<Record<WallpaperSource, boolean>>;
}

export type SourceFilter = "all" | WallpaperSource;
export type OrientationFilter = "all" | "landscape" | "portrait" | "square";
export type SizeFilter = "all" | "large" | "medium" | "small";
export type ColorFilter =
  | "all" | "red" | "orange" | "yellow" | "green"
  | "turquoise" | "blue" | "violet" | "pink"
  | "brown" | "black" | "gray" | "white"
  | (string & {});

export const SOURCE_LABELS: Record<WallpaperSource, string> = {
  pexels: "Vivid",
  unsplash: "Artisan",
  wallhaven: "HQ Walls",
  openverse: "Commons",
};

export const SOURCE_COLORS: Record<WallpaperSource, string> = {
  pexels: "bg-violet-500/40 border-violet-500/30",
  unsplash: "bg-emerald-500/40 border-emerald-500/30",
  wallhaven: "bg-orange-500/40 border-orange-500/30",
  openverse: "bg-teal-500/40 border-teal-500/30",
};
