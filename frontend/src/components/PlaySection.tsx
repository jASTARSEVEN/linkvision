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
      // const message = String(e?.message || e || '');
      // If live is not started yet (409), retry with backoff up to a limit
      // if (message.includes('409') || message.toLowerCase().includes('live broadcast not started')) {
      //   // Avoid multiple timers
      //   if (retryTimerRef.current == null) {
      //     const retryDelayMs = 3000; // 3s
      //     const maxAttempts = 60; // ~3 minutes
      //     retryTimerRef.current = window.setInterval(async () => {
      //       if (isActive()) {
      //         // Success - stop retrying
      //         if (retryTimerRef.current != null) {
      //           clearInterval(retryTimerRef.current);
      //           retryTimerRef.current = null;
      //         }
      //         return;
      //       }
      //       if (attemptsRef.current >= maxAttempts) {
      //         if (retryTimerRef.current != null) {
      //           clearInterval(retryTimerRef.current);
      //           retryTimerRef.current = null;
      //         }
      //         return;
      //       }
      //       attemptsRef.current += 1;
      //       try {
      //         await start(url, videoRef.current);
      //       } catch (err) {
      //         // Keep retrying until success or max attempts
      //       }
      //     }, retryDelayMs) as unknown as number;
      //   }
      // }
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

    // Properly close connection when leaving / refreshing
    // return () => {
    //   if (retryTimerRef.current != null) {
    //     clearInterval(retryTimerRef.current);
    //     retryTimerRef.current = null;
    //   }
    //   attemptsRef.current = 0;
    //   stop(videoRef.current);
    // };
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
