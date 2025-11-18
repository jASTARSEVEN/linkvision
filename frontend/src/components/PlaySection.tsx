import { useRef, useEffect, useCallback } from 'react';
import { useWHEPClient } from '@/hooks/useWHEPClient'; 

interface PlaySectionProps {
  thumbnailUrl?: string;
  status?: boolean;
}

const PlaySection: React.FC<PlaySectionProps> = ({ thumbnailUrl, status }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const { start, stop } = useWHEPClient();
  
  const handleStartPlay = useCallback(async (url: string): Promise<void> => {
    const trimmedUrl = url.trim();
    if (!trimmedUrl) {
      return;
    }

    try {
      await start(trimmedUrl, videoRef.current);
    } catch (e: any) {
      console.error('Failed to start playback:', e); 
    }
  }, [start]);

  useEffect(() => { 
    const initPlayback = async () => {
      if (!thumbnailUrl || !status) {
        return;
      }

      try {
        // Clean up any stale session from previous connection
        await stop(videoRef.current);
        // Start fresh playback with current URL
        await handleStartPlay(thumbnailUrl);
      } catch (err) { 
        console.error('Init playback failed', err);
      }
    };

    if (status && thumbnailUrl) {
      initPlayback();
    } else if (!status) {
      stop(videoRef.current);
    }

    // Cleanup function: stop playback when component unmounts or dependencies change
    return () => {
      stop(videoRef.current);
    };
 
  }, [status, thumbnailUrl, handleStartPlay, stop]);

  return (
    <section className="flex flex-1 h-full">
      <div className="row relative mt-2 flex-1">
        <div className="relative w-full h-full flex">
          <video
            ref={videoRef}
            id="remoteVideo"
            preload="none"
            autoPlay
            playsInline 
            style={{
              width: '100%',
              height: 'auto',
              display: 'block',
              backgroundColor: '#000',
            }}
          />
        </div>
      </div>
 
    </section>
  );
};

export default PlaySection;
