import { NextRequest, NextResponse } from "next/server";
import { getWallpapers, QUERY_MAP } from "@/lib/wallpapers";
import { SourceFilter, OrientationFilter, SizeFilter, ColorFilter } from "@/types/wallpaper";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawQuery    = searchParams.get("query") ?? "";
  const query       = rawQuery ? (QUERY_MAP[rawQuery] ?? rawQuery) : "";
  const orientation = (searchParams.get("orientation") || "landscape") as OrientationFilter;
  const source      = (searchParams.get("source") || "all") as SourceFilter;
  const color       = (searchParams.get("color")  || "all") as ColorFilter;
  const color2      = (searchParams.get("color2") || "all") as ColorFilter;
  const size        = (searchParams.get("size")   || "all") as SizeFilter;
  const perPage     = parseInt(searchParams.get("per_page") || "80", 10);

  const legacyPage    = parseInt(searchParams.get("page") || "1", 10);
  const pexelsPage    = parseInt(searchParams.get("pexelsPage")    || legacyPage.toString(), 10);
  const unsplashPage  = parseInt(searchParams.get("unsplashPage")  || legacyPage.toString(), 10);
  const wallhavenPage = parseInt(searchParams.get("wallhavenPage") || legacyPage.toString(), 10);
  const openversePage = parseInt(searchParams.get("openversePage") || legacyPage.toString(), 10);

  if (!process.env.PEXELS_API_KEY || !process.env.UNSPLASH_ACCESS_KEY) {
    return NextResponse.json({ error: "API keys not configured" }, { status: 500 });
  }

  try {
    const data = await getWallpapers({
      query, pexelsPage, unsplashPage, wallhavenPage, openversePage,
      perPage, source, orientation, color, color2, size,
    });
    return NextResponse.json(data);
  } catch (error) {
    console.error("Wallpapers fetch error:", error);
    return NextResponse.json({ error: "Failed to fetch wallpapers" }, { status: 500 });
  }
}
