import { NextRequest, NextResponse } from "next/server";
import { getWallpapers, QUERY_MAP } from "@/lib/wallpapers";
import { SourceFilter, OrientationFilter } from "@/types/wallpaper";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawQuery = searchParams.get("query") || "wallpaper";
  const query = QUERY_MAP[rawQuery] ?? rawQuery;
  const orientation = (searchParams.get("orientation") || "landscape") as OrientationFilter;
  const source = (searchParams.get("source") || "all") as SourceFilter;
  const perPage = parseInt(searchParams.get("per_page") || "80", 10);

  // Per-source pages — sent independently by the client so each source paginates at its own rate.
  // Fall back to the legacy `page` param so old callers still work.
  const legacyPage = parseInt(searchParams.get("page") || "1", 10);
  const pexelsPage = parseInt(searchParams.get("pexelsPage") || legacyPage.toString(), 10);
  const unsplashPage = parseInt(searchParams.get("unsplashPage") || legacyPage.toString(), 10);

  if (!process.env.PEXELS_API_KEY || !process.env.UNSPLASH_ACCESS_KEY) {
    return NextResponse.json({ error: "API keys not configured" }, { status: 500 });
  }

  try {
    const data = await getWallpapers({ query, pexelsPage, unsplashPage, perPage, source, orientation });
    return NextResponse.json(data);
  } catch (error) {
    console.error("Wallpapers fetch error:", error);
    return NextResponse.json({ error: "Failed to fetch wallpapers" }, { status: 500 });
  }
}
