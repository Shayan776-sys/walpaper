import { memo } from "react";
import VideoCard from "./VideoCard";
import { VideoItem } from "@/types/video";

interface VideoGridProps {
  videos: VideoItem[];
  onVideoClick: (video: VideoItem) => void;
}

function VideoGrid({ videos, onVideoClick }: VideoGridProps) {
  if (videos.length === 0) return null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {videos.map((video) => (
        <VideoCard key={video.id} video={video} onClick={onVideoClick} />
      ))}
    </div>
  );
}

export default memo(VideoGrid);
