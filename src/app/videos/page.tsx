import { getCachedInitialVideos } from "@/lib/videos";
import VideosClient from "@/components/VideosClient";

export const revalidate = 3600;

export default async function VideosPage() {
  const initialData = await getCachedInitialVideos();

  return (
    <VideosClient
      initialVideos={initialData.videos}
      initialHasMore={initialData.hasMore}
    />
  );
}
