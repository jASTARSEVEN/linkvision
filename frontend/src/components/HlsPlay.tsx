import { useEffect, useRef } from "react";
import Hls from "hls.js";

interface HlsPlayProps {
  thumbnailUrl?: string;
}

const HlsPlay: React.FC<HlsPlayProps> = ({ thumbnailUrl }) => {
    const videoRef = useRef<HTMLVideoElement | null>(null);

    useEffect(() => {
      const video = videoRef.current;
      if (!video || !thumbnailUrl) return;

      if (video.canPlayType("application/vnd.apple.mpegurl")) {
        video.src = thumbnailUrl;
      } else if (Hls.isSupported()) {
        const hls = new Hls();
        hls.loadSource(thumbnailUrl);
        hls.attachMedia(video);
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          video.play().catch((err) => console.error("Autoplay blocked:", err));
        });

        return () => {
          hls.destroy();
        };
      } else {
        console.error("HLS is not supported in this browser.");
      }
    }, [thumbnailUrl]);

  return (
    <div className="space-y-4" style={{ width: '16rem' }}>
      <div style={{ width: '100%', height: '9rem', backgroundColor: '#000', overflow: 'hidden' }}>  
        <video
          ref={videoRef}
          id="remoteVideo"
          preload="metadata"
          autoPlay
          playsInline
          controls
          style={{
            width: '100%',
            height: 'auto',
            display: 'block',
            backgroundColor: '#000',
          }}
        />
      </div>
    </div>
  );
};

export default HlsPlay;
