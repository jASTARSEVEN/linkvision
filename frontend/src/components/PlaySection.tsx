import { useState, useRef, useEffect, useRef as useRefHook } from 'react';
import { useWHEPClient } from '@/hooks/useWHEPClient'; 

interface PlaySectionProps {
  thumbnailUrl?: string;
  input_uid?: string;
}

const PlaySection: React.FC<PlaySectionProps> = ({ thumbnailUrl, input_uid }) => {
  const [playUrl] = useState<string>(thumbnailUrl || '');
  // const [error, setError] = useState<string>('');
  // const [success, setSuccess] = useState<string>('');
  const videoRef = useRef<HTMLVideoElement>(null);
  const retryTimerRef = useRefHook<number | null>(null);
  const attemptsRef = useRefHook<number>(0);
  const { start, stop, isActive } = useWHEPClient(); 

    // WebSocket connection for real-time status updates
    useEffect(() => {
      // Derive WebSocket URL from API base URL or use env variable
      const getWebSocketUrl = () => {
        if (import.meta.env.VITE_WS_URL) {
          return import.meta.env.VITE_WS_URL;
        }
        const apiUrl = import.meta.env.VITE_API_URL || `https://${window.location.host}/api/v1`;
        // Convert http:// to ws:// and remove /api/v1
        const wsUrl = apiUrl.replace('https://', 'wss://').replace('/api/v1', '');
        return `${wsUrl}/ws/streams`;
      }; 
      const ws = new WebSocket(getWebSocketUrl());
  
      ws.onopen = () => {
        console.log("🟢 Connected to stream status updates");
      };
  
      ws.onmessage = async (msg) => {
        try {
          const data = JSON.parse(msg.data);
          console.log("📨 WebSocket message received:", data);
          
          if (data.event === "stream_status_changed") {
            console.log("🔄 Stream status changed:", data.stream_id);
            if (data.stream_id === input_uid) {
              const initPlayback = async () => {
                try {
                  // Clean up any stale session from previous connection
                  if (videoRef.current) {
                    try {
                      const s = videoRef.current.srcObject as MediaStream | null
                      if (s) {
                        s.getTracks().forEach((t) => t.stop())
                        s.getTracks().forEach((t) => s.removeTrack(t))
                      }
                      videoRef.current.srcObject = null
                      videoRef.current.load()
                    } catch (e) {
                      console.warn('Error formatting old media', e)
                    }
                  } 
                  await stop(videoRef.current);
                  // Start fresh playback
                  await handleStartPlay();
                } catch (err) {
                  console.error('Init playback failed', err);
                }
              };
          
              initPlayback();
            }
          }
        } catch (err) {
          console.error("Error parsing WebSocket message:", err);
        }
      };
  
      ws.onerror = (error) => {
        console.error("❌ WebSocket error:", error);
      };
  
      ws.onclose = () => {
        console.log("🔴 WebSocket disconnected");
      };
  
      // Cleanup on unmount
      return () => {
        ws.close();
      };
    }, []);   
  
  const handleStartPlay = async (): Promise<void> => {
    const url = playUrl.trim();
    if (!url) {
      // setError('Paste your playback (webRTCPlayback) URL from Cloudflare live input.');
      return;
    }

    // setError('');
    // setSuccess('');

    try {
      await start(url, videoRef.current);
      // toast({
      //   title: 'Success',
      //   description: 'Playback started successfully!',
      // });
    } catch (e: any) {
      console.error(e);
      const message = String(e?.message || e || '');
      // If live is not started yet (409), retry with backoff up to a limit
      if (message.includes('409') || message.toLowerCase().includes('live broadcast not started')) {
        // Avoid multiple timers
        if (retryTimerRef.current == null) {
          const retryDelayMs = 3000; // 3s
          const maxAttempts = 60; // ~3 minutes
          retryTimerRef.current = window.setInterval(async () => {
            if (isActive()) {
              // Success - stop retrying
              if (retryTimerRef.current != null) {
                clearInterval(retryTimerRef.current);
                retryTimerRef.current = null;
              }
              return;
            }
            if (attemptsRef.current >= maxAttempts) {
              if (retryTimerRef.current != null) {
                clearInterval(retryTimerRef.current);
                retryTimerRef.current = null;
              }
              return;
            }
            attemptsRef.current += 1;
            try {
              await start(url, videoRef.current);
            } catch (err) {
              // Keep retrying until success or max attempts
            }
          }, retryDelayMs) as unknown as number;
        }
      }
      // toast({
      //   title: 'Error',
      //   description: 'Play failed: ' + (e?.message ?? String(e)),
      //   variant: 'destructive',
      // });
    }
  };

  useEffect(() => {
    window.location.reload();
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
 
    initPlayback();

    // Properly close connection when leaving / refreshing
    return () => {
      if (retryTimerRef.current != null) {
        clearInterval(retryTimerRef.current);
        retryTimerRef.current = null;
      }
      attemptsRef.current = 0;
      stop(videoRef.current);
    };
  }, []);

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
 
    </section>
  );
};

export default PlaySection;
