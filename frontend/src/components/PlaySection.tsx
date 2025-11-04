import { useState, useRef, useEffect } from 'react';
import { useWHEPClient } from '@/hooks/useWHEPClient'; 

interface PlaySectionProps {
  thumbnailUrl?: string;
  status?: boolean;
}

const PlaySection: React.FC<PlaySectionProps> = ({ thumbnailUrl, status }) => {
  const [playUrl] = useState<string>(thumbnailUrl || '');
  const videoRef = useRef<HTMLVideoElement>(null);
  // const retryTimerRef = useRefHook<number | null>(null);
  // const attemptsRef = useRefHook<number>(0);
  const { start, stop } = useWHEPClient();
  
  const handleStartPlay = async (): Promise<void> => {
    const url = playUrl.trim();
    if (!url) {
      return;
    }

    try {
      await start(url, videoRef.current);
    } catch (e: any) {
      console.error(e); 
    }
  };

  useEffect(() => { 
    const initPlayback = async () => {
      try {
        // Clean up any stale session from previous connection
        await stop(videoRef.current);
        // Start fresh playback
        await handleStartPlay();
      } catch (err) { 
        console.error('Init playback failed', err);
      }
    };

    status && initPlayback();
    
    if(!status) {
      stop(videoRef.current);
    }
 
  }, [status]);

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
