import { getCachedInitialWallpapers } from "@/lib/wallpapers";
import WallpapersClient from "@/components/WallpapersClient";

// Cache the full page output for 1 hour
export const revalidate = 3600;

export default async function Home() {
  const initialData = await getCachedInitialWallpapers();

  return (
    <WallpapersClient
      initialPhotos={initialData.photos}
      initialHasMore={initialData.hasMore}
    />
  );
}
