import { NextRequest, NextResponse } from "next/server";
import { getVideos } from "@/lib/videos";
import { VideoSourceFilter, VideoOrientationFilter } from "@/types/video";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);

  const query       = searchParams.get("query")       || "nature cinematic beautiful";
  const source      = (searchParams.get("source")      || "all") as VideoSourceFilter;
  const orientation = (searchParams.get("orientation") || "landscape") as VideoOrientationFilter;
  const perPage     = parseInt(searchParams.get("per_page") || "80", 10);

  const legacyPage  = parseInt(searchParams.get("page")        || "1", 10);
  const pexelsPage  = parseInt(searchParams.get("pexelsPage")  || legacyPage.toString(), 10);
  const pixabayPage = parseInt(searchParams.get("pixabayPage") || legacyPage.toString(), 10);

  try {
    const data = await getVideos({ query, pexelsPage, pixabayPage, perPage, source, orientation });
    return NextResponse.json(data);
  } catch (err) {
    console.error("Videos API error:", err);
    return NextResponse.json({ error: "Failed to fetch videos" }, { status: 500 });
  }
}
