import { unstable_cache } from "next/cache";
import {
  WallpaperPhoto, WallpaperResponse,
  SourceFilter, OrientationFilter, WallpaperSource,
} from "@/types/wallpaper";

export const QUERY_MAP: Record<string, string> = {
  wallpaper: "wallpaper HD desktop",
  nature: "nature landscape scenery",
  cars: "cars automotive sports car",
  anime: "anime digital art illustration",
  technology: "technology digital futuristic",
  space: "space galaxy cosmos stars nebula",
  architecture: "architecture building cityscape",
  abstract: "abstract art colorful digital",
  mountains: "mountains peak landscape scenic",
  ocean: "ocean sea beach waves",
  city: "city skyline urban night",
  animals: "animals wildlife nature",
};

// ─── Raw API shapes ──────────────────────────────────────────────────────────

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

interface WallhavenPhoto {
  id: string; url: string; path: string;
  dimension_x: number; dimension_y: number;
  category: string; purity: string;
  colors: string[];
  thumbs: { large: string; original: string; small: string };
  uploader?: { username: string };
}

interface OpenversePhoto {
  id: string; title: string | null;
  creator: string | null; creator_url: string | null;
  url: string; thumbnail: string | null;
  foreign_landing_url: string;
  width: number | null; height: number | null;
  license: string;
}

// ─── Normalizers ─────────────────────────────────────────────────────────────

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

function normalizeWallhaven(p: WallhavenPhoto): WallpaperPhoto {
  const photographer = p.uploader?.username || "Wallhaven";
  return {
    id: `wallhaven-${p.id}`, source: "wallhaven",
    width: p.dimension_x, height: p.dimension_y,
    photographerName: photographer,
    photographerUrl: `https://wallhaven.cc/user/${photographer}`,
    avgColor: p.colors?.[0] || "#1e293b",
    alt: `${p.category} wallpaper`,
    urls: {
      original: p.path, large: p.path,
      medium: p.thumbs.large, small: p.thumbs.large,
      thumb: p.thumbs.small, desktop: p.path,
    },
    pageUrl: p.url,
  };
}

function normalizeOpenverse(p: OpenversePhoto): WallpaperPhoto {
  return {
    id: `openverse-${p.id}`, source: "openverse",
    width: p.width || 1920, height: p.height || 1080,
    photographerName: p.creator || "Unknown",
    photographerUrl: p.creator_url || "",
    avgColor: "#1e293b",
    alt: p.title || "Wallpaper",
    urls: {
      original: p.url, large: p.url,
      medium: p.url,
      small: p.thumbnail || p.url,
      thumb: p.thumbnail || p.url,
      desktop: p.url,
    },
    pageUrl: p.foreign_landing_url || p.url,
  };
}

// ─── Shuffler ────────────────────────────────────────────────────────────────

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const EMPTY = { photos: [] as WallpaperPhoto[], total: 0, hasMore: false } as const;

// ─── Source fetchers ──────────────────────────────────────────────────────────

async function _fetchPexels(query: string, page: number, perPage: number, orientation: string) {
  const apiKey = process.env.PEXELS_API_KEY;
  if (!apiKey) return EMPTY;
  const orientParam = orientation !== "all" ? `&orientation=${orientation}` : "";
  const res = await fetch(
    `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&page=${page}&per_page=${perPage}${orientParam}`,
    { headers: { Authorization: apiKey }, next: { revalidate: 3600 } }
  );
  if (!res.ok) return EMPTY;
  const data = await res.json();
  return {
    photos: (data.photos as PexelsPhoto[]).map(normalizePexels),
    total: data.total_results as number,
    hasMore: !!data.next_page,
  };
}

async function _fetchUnsplash(query: string, page: number, perPage: number, orientation: string) {
  const accessKey = process.env.UNSPLASH_ACCESS_KEY;
  if (!accessKey) return EMPTY;
  const orientParam = orientation !== "all" ? `&orientation=${orientation}` : "";
  const res = await fetch(
    `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&page=${page}&per_page=${perPage}${orientParam}`,
    { headers: { Authorization: `Client-ID ${accessKey}` }, next: { revalidate: 3600 } }
  );
  if (!res.ok) return EMPTY;
  const data = await res.json();
  return {
    photos: (data.results as UnsplashPhoto[]).map(normalizeUnsplash),
    total: data.total as number,
    hasMore: page < data.total_pages,
  };
}

async function _fetchWallhaven(query: string, page: number, orientation: string) {
  const apiKey = process.env.WALLHAVEN_API_KEY;
  const headers: Record<string, string> = {};
  if (apiKey) headers["X-API-Key"] = apiKey;

  let ratios = "";
  if (orientation === "landscape") ratios = "16x9,16x10,21x9";
  else if (orientation === "portrait") ratios = "9x16,10x16";

  const params = new URLSearchParams({
    q: query,
    page: page.toString(),
    purity: "100",   // SFW only
    categories: "111",
    sorting: "relevance",
    atleast: "1280x720",
  });
  if (ratios) params.set("ratios", ratios);

  const res = await fetch(
    `https://wallhaven.cc/api/v1/search?${params}`,
    { headers, next: { revalidate: 3600 } }
  );
  if (!res.ok) return EMPTY;
  const data = await res.json();
  return {
    photos: (data.data as WallhavenPhoto[]).map(normalizeWallhaven),
    total: (data.meta?.total as number) || 0,
    hasMore: ((data.meta?.current_page as number) || 1) < ((data.meta?.last_page as number) || 1),
  };
}

async function _fetchOpenverse(query: string, page: number, orientation: string) {
  const params = new URLSearchParams({
    q: query,
    page: page.toString(),
    page_size: "20",
    license_type: "all",
    min_width: "1280",
    min_height: "720",
  });
  if (orientation !== "all") params.set("orientation", orientation);

  const headers: Record<string, string> = { Accept: "application/json" };
  const token = process.env.OPENVERSE_ACCESS_TOKEN;
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(
    `https://api.openverse.engineering/v1/images/?${params}`,
    { headers, next: { revalidate: 3600 } }
  );
  if (!res.ok) return EMPTY;
  const data = await res.json();
  return {
    photos: (data.results as OpenversePhoto[]).map(normalizeOpenverse),
    total: (data.count as number) || 0,
    hasMore: page < ((data.page_count as number) || 1),
  };
}

// ─── Main resolver ────────────────────────────────────────────────────────────

export async function getWallpapers(params: {
  rawQuery?: string;
  query?: string;
  page?: number;          // legacy single-page (SSR / getCachedInitialWallpapers)
  pexelsPage?: number;
  unsplashPage?: number;
  wallhavenPage?: number;
  openversePage?: number;
  perPage: number;
  source: SourceFilter;
  orientation: OrientationFilter;
}): Promise<WallpaperResponse> {
  const query = params.query ??
    (QUERY_MAP[params.rawQuery ?? "wallpaper"] ?? params.rawQuery ?? "wallpaper HD desktop");
  const { perPage, source, orientation } = params;

  // Fall back to the legacy `page` for SSR calls that don't provide per-source pages
  const pexelsPage   = params.pexelsPage   ?? params.page ?? 1;
  const unsplashPage = params.unsplashPage ?? params.page ?? 1;
  const wallhavenPage = params.wallhavenPage ?? params.page ?? 1;
  const openversePage = params.openversePage ?? params.page ?? 1;

  const skip = Promise.resolve(EMPTY);

  let photos: WallpaperPhoto[] = [];
  let totalResults = 0;
  const hmp: Partial<Record<WallpaperSource, boolean>> = {
    pexels: false, unsplash: false, wallhaven: false, openverse: false,
  };

  if (source === "pexels") {
    const r = await _fetchPexels(query, pexelsPage, Math.min(perPage, 80), orientation);
    photos = r.photos; totalResults = r.total; hmp.pexels = r.hasMore;

  } else if (source === "unsplash") {
    const r = await _fetchUnsplash(query, unsplashPage, Math.min(perPage, 30), orientation);
    photos = r.photos; totalResults = r.total; hmp.unsplash = r.hasMore;

  } else if (source === "wallhaven") {
    const r = await _fetchWallhaven(query, wallhavenPage, orientation);
    photos = r.photos; totalResults = r.total; hmp.wallhaven = r.hasMore;

  } else if (source === "openverse") {
    const r = await _fetchOpenverse(query, openversePage, orientation);
    photos = r.photos; totalResults = r.total; hmp.openverse = r.hasMore;

  } else {
    // "all" — page = 0 signals "skip this source (exhausted)"
    const [pR, uR, wR, oR] = await Promise.allSettled([
      pexelsPage   > 0 ? _fetchPexels(query, pexelsPage, Math.min(perPage, 80), orientation) : skip,
      unsplashPage > 0 ? _fetchUnsplash(query, unsplashPage, Math.min(perPage, 30), orientation) : skip,
      wallhavenPage > 0 ? _fetchWallhaven(query, wallhavenPage, orientation) : skip,
      openversePage > 0 ? _fetchOpenverse(query, openversePage, orientation) : skip,
    ]);
    const pr = pR.status === "fulfilled" ? pR.value : EMPTY;
    const ur = uR.status === "fulfilled" ? uR.value : EMPTY;
    const wr = wR.status === "fulfilled" ? wR.value : EMPTY;
    const or = oR.status === "fulfilled" ? oR.value : EMPTY;

    photos = shuffle([...pr.photos, ...ur.photos, ...wr.photos, ...or.photos]);
    totalResults = pr.total + ur.total + wr.total + or.total;
    hmp.pexels    = pexelsPage   > 0 ? pr.hasMore : false;
    hmp.unsplash  = unsplashPage > 0 ? ur.hasMore : false;
    hmp.wallhaven = wallhavenPage > 0 ? wr.hasMore : false;
    hmp.openverse = openversePage > 0 ? or.hasMore : false;
  }

  return {
    photos,
    totalResults,
    hasMore: Object.values(hmp).some(Boolean),
    page: pexelsPage,
    hasMorePerSource: hmp,
  };
}

// ─── SSR cache ────────────────────────────────────────────────────────────────

export const getCachedInitialWallpapers = unstable_cache(
  () => getWallpapers({ query: "wallpaper HD desktop", page: 1, perPage: 80, source: "all", orientation: "landscape" }),
  ["initial-wallpapers"],
  { revalidate: 3600 }
);
