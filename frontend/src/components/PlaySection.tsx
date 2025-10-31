import { useState, useRef, useEffect, useRef as useRefHook } from 'react';
import { useWHEPClient } from '@/hooks/useWHEPClient'; 
// import { api } from '@/lib/api';

interface PlaySectionProps {
  thumbnailUrl?: string;
  input_uid?: string;
}

const PlaySection: React.FC<PlaySectionProps> = ({ thumbnailUrl, input_uid: _input_uid }) => {
  const [playUrl] = useState<string>(thumbnailUrl || '');
  // const [error, setError] = useState<string>('');
  // const [success, setSuccess] = useState<string>('');
  const videoRef = useRef<HTMLVideoElement>(null);
  const retryTimerRef = useRefHook<number | null>(null);
  const attemptsRef = useRefHook<number>(0);
  const { start, stop, isActive } = useWHEPClient(); 

  // const [user, setUser] = useState<any | null>(null);
  // const wsRef = useRef<WebSocket | null>(null);
  // console.log('@@@user: current user', user);
  // useEffect(() => {
  //   const getUser = async () => {
  //     const user = await api.getCurrentUser();
  //     setUser(user);
  //   }
  //   getUser();
  // }, []);
  // const wsRef = useRef<WebSocket | null>(null);
  // const stopRef = useRefHook(stop);
  // const inputUidRef = useRefHook(input_uid);
  
  // // Keep refs updated with latest values
  // useEffect(() => {
  //   stopRef.current = stop;
  //   inputUidRef.current = input_uid;
  // }, [stop, input_uid]);
  
  // // WebSocket connection for real-time status updates
  // useEffect(() => {
  //   const userId = user?.id;
  //   if (!userId) {
  //     console.log('User not loaded yet, skipping WebSocket connection');
  //     return;
  //   }

  //   // Don't reconnect if we already have a connection
  //   if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
  //     console.log('WebSocket already connected, skipping new connection');
  //     return;
  //   }

  //   const getWebSocketUrl = () => {
  //     if (import.meta.env.VITE_WS_URL) {
  //       return `${import.meta.env.VITE_WS_URL}/${userId}`;
  //     }
  //     const apiUrl = import.meta.env.VITE_API_URL || `https://${window.location.host}/api/v1`;
  //     // Convert http:// to ws:// and remove /api/v1
  //     const wsUrl = apiUrl.replace('https://', 'wss://').replace('/api/v1', '');
  //     return `${wsUrl}/ws/user/${userId}`;
  //   }; 
  //   const ws = new WebSocket(getWebSocketUrl());
  //   wsRef.current = ws;
  
  //   ws.onopen = () => {
  //     console.log("🟢 Connected to stream status updates");
  //   };
  
  //   ws.onmessage = async (msg) => {
  //     try {
  //       const data = JSON.parse(msg.data);
  //       console.log("📨 WebSocket message received:", data);
        
  //       if (data.event === "stream_status_changed_user") {
  //         console.log("🔄 Stream status changed:", data.stream_id);
  //         // Use ref to get latest input_uid value
  //         if (data.stream_id === inputUidRef.current && data.status === true) {
  //           const initPlayback = async () => {
  //             try {
  //               // Clean up any stale session from previous connection
  //               if (videoRef.current) {
  //                 try {
  //                   const s = videoRef.current.srcObject as MediaStream | null
  //                   if (s) {
  //                     s.getTracks().forEach((t) => t.stop())
  //                     s.getTracks().forEach((t) => s.removeTrack(t))
  //                   }
  //                   videoRef.current.srcObject = null
  //                   videoRef.current.load()
  //                 } catch (e) {
  //                   console.warn('Error formatting old media', e)
  //                 }
  //               } 
  //               // Use ref to get latest stop function
  //               await stopRef.current(videoRef.current);
  //               // Start fresh playback
  //               await handleStartPlay();
  //             } catch (err) {
  //               console.error('Init playback failed', err);
  //             }
  //           };
        
  //           initPlayback();
  //         } else {
  //           // Clear video content and display black when status is false
  //           if (videoRef.current) {
              
  //             try {
  //               // Stop the WHEP client
  //               await stopRef.current(videoRef.current);
                
  //               // Stop all media tracks
  //               const stream = videoRef.current.srcObject as MediaStream | null;
  //               if (stream) {
  //                 stream.getTracks().forEach((track) => track.stop());
  //                 stream.getTracks().forEach((track) => stream.removeTrack(track));
  //               }
                
  //               // Clear video source
  //               videoRef.current.srcObject = null;
                
  //               // Pause and reload to ensure black display
  //               videoRef.current.pause();
  //               videoRef.current.load();
  //             } catch (err) {
  //               console.error('Error clearing video content:', err);
  //             }
  //           }
  //           if (videoRef.current) {
  //             videoRef.current.srcObject = null;
  //             videoRef.current.pause();
  //             videoRef.current.load();
  //           }
  //           console.log("ddddddddddddddddd")
  //         }
  //       }
  //     } catch (err) {
  //       console.error("Error parsing WebSocket message:", err);
  //     }
  //   };
  
  //   ws.onerror = (error) => {
  //     console.error("❌ WebSocket error:", error);
  //   };
  
  //   ws.onclose = () => {
  //     console.log("🔴 WebSocket disconnected");
  //     wsRef.current = null;
  //   };
  
  //   // Cleanup on unmount or when userId changes
  //   return () => {
  //     if (wsRef.current) {
  //       wsRef.current.close();
  //       wsRef.current = null;
  //     }
  //   };
  // }, []); // Only depend on userId - use refs for other values   
  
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
