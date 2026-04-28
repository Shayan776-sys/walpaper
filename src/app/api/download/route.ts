import { NextRequest, NextResponse } from "next/server";

const ALLOWED_PREFIXES = [
  "https://images.pexels.com",
  "https://images.unsplash.com",
  "https://w.wallhaven.cc",
  "https://th.wallhaven.cc",
];

// Openverse images are served from many partner CDNs — match by known hostnames
const OPENVERSE_HOSTS = [
  "staticflickr.com",
  "wikimedia.org",
  "rawpixel.com",
  "openverse.org",
  "wordpress.org",
  "live.staticflickr.com",
];

function isAllowed(url: string): boolean {
  if (ALLOWED_PREFIXES.some((p) => url.startsWith(p))) return true;
  try {
    const { hostname } = new URL(url);
    return OPENVERSE_HOSTS.some((h) => hostname === h || hostname.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const url      = searchParams.get("url");
  const filename = searchParams.get("filename") || "wallpaper.jpg";

  if (!url || !isAllowed(url)) {
    return NextResponse.json({ error: "Invalid URL" }, { status: 400 });
  }

  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error("Failed to fetch image");

    const contentType  = response.headers.get("content-type") || "image/jpeg";
    const arrayBuffer  = await response.arrayBuffer();

    return new NextResponse(arrayBuffer, {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch (error) {
    console.error("Download error:", error);
    return NextResponse.json({ error: "Download failed" }, { status: 500 });
  }
}
