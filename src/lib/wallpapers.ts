import { unstable_cache } from "next/cache";
import { WallpaperPhoto, WallpaperResponse, SourceFilter, OrientationFilter } from "@/types/wallpaper";

export const QUERY_MAP: Record<string, string> = {
  wallpaper: "wallpaper HD desktop",
  nature: "nature landscape scenery wallpaper",
  cars: "cars automotive sports car wallpaper",
  anime: "anime digital art illustration wallpaper",
  technology: "technology digital futuristic wallpaper",
  space: "space galaxy cosmos stars nebula wallpaper",
  architecture: "architecture building cityscape wallpaper",
  abstract: "abstract art colorful digital wallpaper",
  mountains: "mountains peak landscape scenic wallpaper",
  ocean: "ocean sea beach waves wallpaper",
  city: "city skyline urban night wallpaper",
  animals: "animals wildlife nature wallpaper",
};

interface PexelsPhoto {
  id: number; width: number; height: number; url: string;
  photographer: string; photographer_url: string; avg_color: string; alt: string;
  src: { original: string; large2x: string; large: string; medium: string; tiny: string };
}

interface UnsplashPhoto {
  id: string; width: number; height: number; color: string; alt_description: string | null;
  urls: { raw: string; full: string; regular: string; small: string; thumb: string };
  links: { html: string };
  user: { name: string; links: { html: string } };
}

function unsplashDesktopUrl(raw: string): string {
  const sep = raw.includes("?") ? "&" : "?";
  return `${raw}${sep}w=1920&h=1080&fit=crop&crop=entropy&auto=format&q=85`;
}

function normalizePexels(p: PexelsPhoto): WallpaperPhoto {
  return {
    id: `pexels-${p.id}`, source: "pexels",
    width: p.width, height: p.height,
    photographerName: p.photographer, photographerUrl: p.photographer_url,
    avgColor: p.avg_color, alt: p.alt || `Photo by ${p.photographer}`,
    urls: { original: p.src.original, large: p.src.large2x, medium: p.src.large, small: p.src.medium, thumb: p.src.tiny, desktop: p.src.large2x },
    pageUrl: p.url,
  };
}

function normalizeUnsplash(p: UnsplashPhoto): WallpaperPhoto {
  return {
    id: `unsplash-${p.id}`, source: "unsplash",
    width: p.width, height: p.height,
    photographerName: p.user.name, photographerUrl: p.user.links.html,
    avgColor: p.color || "#1e293b", alt: p.alt_description || `Photo by ${p.user.name}`,
    urls: { original: p.urls.raw, large: p.urls.full, medium: p.urls.regular, small: p.urls.small, thumb: p.urls.thumb, desktop: unsplashDesktopUrl(p.urls.raw) },
    pageUrl: p.links.html,
  };
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

async function _fetchPexels(query: string, page: number, perPage: number, orientation: string) {
  const apiKey = process.env.PEXELS_API_KEY!;
  const orientParam = orientation !== "all" ? `&orientation=${orientation}` : "";
  const res = await fetch(
    `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&page=${page}&per_page=${perPage}${orientParam}`,
    { headers: { Authorization: apiKey }, next: { revalidate: 3600 } }
  );
  if (!res.ok) return { photos: [] as WallpaperPhoto[], total: 0, hasMore: false };
  const data = await res.json();
  return { photos: (data.photos as PexelsPhoto[]).map(normalizePexels), total: data.total_results as number, hasMore: !!data.next_page };
}

async function _fetchUnsplash(query: string, page: number, perPage: number, orientation: string) {
  const accessKey = process.env.UNSPLASH_ACCESS_KEY!;
  const orientParam = orientation !== "all" ? `&orientation=${orientation}` : "";
  const res = await fetch(
    `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&page=${page}&per_page=${perPage}${orientParam}`,
    { headers: { Authorization: `Client-ID ${accessKey}` }, next: { revalidate: 3600 } }
  );
  if (!res.ok) return { photos: [] as WallpaperPhoto[], total: 0, hasMore: false };
  const data = await res.json();
  return { photos: (data.results as UnsplashPhoto[]).map(normalizeUnsplash), total: data.total as number, hasMore: page < data.total_pages };
}

export async function getWallpapers(params: {
  rawQuery?: string;
  query?: string;
  // Legacy single-page param (used by SSR / getCachedInitialWallpapers)
  page?: number;
  // Per-source pages — preferred for paginated client requests
  pexelsPage?: number;
  unsplashPage?: number;
  perPage: number;
  source: SourceFilter;
  orientation: OrientationFilter;
}): Promise<WallpaperResponse> {
  const query = params.query ?? (QUERY_MAP[params.rawQuery ?? "wallpaper"] ?? params.rawQuery ?? "wallpaper HD desktop");
  const { perPage, source, orientation } = params;

  // Resolve per-source pages, falling back to the legacy `page` param
  const pexelsPage = params.pexelsPage ?? params.page ?? 1;
  const unsplashPage = params.unsplashPage ?? params.page ?? 1;

  let photos: WallpaperPhoto[] = [];
  let totalResults = 0;
  let pexelsHasMore = false;
  let unsplashHasMore = false;

  if (source === "pexels") {
    const r = await _fetchPexels(query, pexelsPage, Math.min(perPage, 80), orientation);
    photos = r.photos; totalResults = r.total; pexelsHasMore = r.hasMore;
  } else if (source === "unsplash") {
    const r = await _fetchUnsplash(query, unsplashPage, Math.min(perPage, 30), orientation);
    photos = r.photos; totalResults = r.total; unsplashHasMore = r.hasMore;
  } else {
    // "all" mode: pexelsPage=0 or unsplashPage=0 means that source is exhausted — skip it
    const [pResult, uResult] = await Promise.allSettled([
      pexelsPage > 0
        ? _fetchPexels(query, pexelsPage, Math.min(perPage, 80), orientation)
        : Promise.resolve({ photos: [] as WallpaperPhoto[], total: 0, hasMore: false }),
      unsplashPage > 0
        ? _fetchUnsplash(query, unsplashPage, Math.min(perPage, 30), orientation)
        : Promise.resolve({ photos: [] as WallpaperPhoto[], total: 0, hasMore: false }),
    ]);
    const pr = pResult.status === "fulfilled" ? pResult.value : { photos: [], total: 0, hasMore: false };
    const ur = uResult.status === "fulfilled" ? uResult.value : { photos: [], total: 0, hasMore: false };
    photos = shuffle([...pr.photos, ...ur.photos]);
    totalResults = pr.total + ur.total;
    pexelsHasMore = pexelsPage > 0 ? pr.hasMore : false;
    unsplashHasMore = unsplashPage > 0 ? ur.hasMore : false;
  }

  return {
    photos,
    totalResults,
    hasMore: pexelsHasMore || unsplashHasMore,
    page: pexelsPage,
    pexelsHasMore,
    unsplashHasMore,
  };
}

// Cached version for SSR — revalidates every hour
export const getCachedInitialWallpapers = unstable_cache(
  () => getWallpapers({ query: "wallpaper HD desktop", page: 1, perPage: 80, source: "all", orientation: "landscape" }),
  ["initial-wallpapers"],
  { revalidate: 3600 }
);
