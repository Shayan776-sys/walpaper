export type VideoSource = "pexels" | "pixabay";
export type VideoSourceFilter = "all" | VideoSource;
export type VideoOrientationFilter = "landscape" | "portrait" | "square" | "all";
export type VideoResolutionFilter = "all" | "hd" | "4k";

export interface VideoFile {
  quality: "uhd" | "hd" | "sd";
  url: string;
  width: number;
  height: number;
}

export interface VideoItem {
  id: string;
  source: VideoSource;
  width: number;
  height: number;
  duration: number;
  thumbnail: string;
  videoFiles: VideoFile[];   // sorted best-quality first
  videographerName: string;
  videographerUrl: string;
  pageUrl: string;
  tags: string[];
}

export interface VideoResponse {
  videos: VideoItem[];
  hasMore: boolean;
  totalResults: number;
  hasMorePerSource: Partial<Record<VideoSource, boolean>>;
}

export const VIDEO_SOURCE_LABELS: Record<VideoSource, string> = {
  pexels:  "Pexels",
  pixabay: "Pixabay",
};

export const VIDEO_SOURCE_COLORS: Record<VideoSource, string> = {
  pexels:  "bg-violet-500/40 border-violet-500/30",
  pixabay: "bg-amber-500/40 border-amber-500/30",
};
