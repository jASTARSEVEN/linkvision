import { useRef, useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { 
  Square,
  Volume2,
  VolumeX,
  Radio
} from 'lucide-react';
import { api } from '@/lib/api';

import { Stream as StreamComponent } from "@cloudflare/stream-react";
interface StreamViewerProps {
  whipUrl: string;
  streamId?: number; // Optional stream ID to identify which stream to delete
}

export default function StreamViewer({ whipUrl, streamId }: StreamViewerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const [isStreaming, setIsStreaming] = useState(true); // Stream is active when this component mounts
  const [volume, setVolume] = useState(0); // Start at 0 to match muted state
  const [isMuted, setIsMuted] = useState(true); // Start muted to allow autoplay on network
  const [previousVolume, setPreviousVolume] = useState(100); // Remember previous volume for unmute

  // Handle tab close - delete stream when user closes the tab
  useEffect(() => {
    const deleteStreamOnClose = () => {
      if (!streamId) return;
      
      // Get auth token for the DELETE request
      const token = localStorage.getItem('ligstream_access_token') || 
                    localStorage.getItem('ligstream_impersonation_token');
      
      // Use fetch with keepalive to ensure request completes even after page unload
      // const apiUrl = `http://localhost:8000/api/v1/streams/${streamId}`;
      const apiUrl = `https://${window.location.host}/api/v1/streams/${streamId}`;
      
      try {
        fetch(apiUrl, {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
          },
          keepalive: true, // Allows request to outlive the page
        }).catch(() => {
          // Silently ignore errors during page unload
        });
        console.log('✅ Stream deletion request sent');
      } catch (error) {
        console.error('❌ Failed to send deletion request:', error);
      }
    };

    const handleBeforeUnload = () => {
      // Reload the original page if it exists (to turn off camera)
      if (window.opener && !window.opener.closed) {
        window.opener.location.reload();
      }
      
      deleteStreamOnClose();
    };

    const handlePageHide = (event: PageTransitionEvent) => {
      // pagehide fires more reliably than beforeunload on mobile/modern browsers
      if (event.persisted) return; // Page is being cached, not closed
      deleteStreamOnClose();
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('pagehide', handlePageHide);

    // Also delete stream on component unmount (e.g., navigation within app)
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('pagehide', handlePageHide);
      deleteStreamOnClose();
    };
  }, [streamId]);
  const stopViewing = () => {
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    
    setIsStreaming(false);
    
    console.log('🛑 Stream viewing stopped');
  };

  const handleStop = async () => {
    stopViewing();
    
    // Delete the stream if streamId is provided
    if (streamId) {
      try {
        await api.deleteStream(streamId);
        console.log('✅ Stream deleted successfully');
      } catch (error) {
        console.error('❌ Failed to delete stream:', error);
      }
    }
    
    // Reload the original page if it exists (to turn off camera)
    if (window.opener && !window.opener.closed) {
      window.opener.location.reload();
    }
    
    window.close(); // Close the tab
  };

  const handleVolumeChange = (value: number[]) => {
    const newVolume = value[0];
    setVolume(newVolume);
    
    // Try to find and control the video element within the StreamComponent
    const videoElement = document.querySelector('video');
    if (videoElement) {
      videoElement.volume = newVolume / 100;
    }
    
    // If user increases volume from 0, unmute
    if (newVolume > 0 && isMuted) {
      setIsMuted(false);
      setPreviousVolume(newVolume);
      if (videoElement) {
        videoElement.muted = false;
      }
    }
    // If user sets volume to 0, mute
    else if (newVolume === 0 && !isMuted) {
      setIsMuted(true);
      if (videoElement) {
        videoElement.muted = true;
      }
    }
    // Update previous volume if not muted
    else if (!isMuted && newVolume > 0) {
      setPreviousVolume(newVolume);
    }
  };

  const toggleMute = () => {
    const newMutedState = !isMuted;
    setIsMuted(newMutedState);
    
    // Try to find and control the video element within the StreamComponent
    const videoElement = document.querySelector('video');
    if (videoElement) {
      videoElement.muted = newMutedState;
    }
    
    if (newMutedState) {
      // Muting: save current volume and set to 0
      if (volume > 0) {
        setPreviousVolume(volume);
      }
      setVolume(0);
      if (videoElement) {
        videoElement.volume = 0;
      }
    } else {
      // Unmuting: restore previous volume
      const restoreVolume = previousVolume > 0 ? previousVolume : 100;
      setVolume(restoreVolume);
      if (videoElement) {
        videoElement.volume = restoreVolume / 100;
      }
    }
  };  

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center p-4">
      <Card className="w-full max-w-6xl shadow-2xl border-2" style={{ borderColor: '#9ed383' }}>
        <div className="p-6 space-y-4">
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b" style={{ borderColor: 'rgba(158, 211, 131, 0.3)' }}>
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg ${isStreaming ? 'animate-pulse' : ''}`} style={{ backgroundColor: 'rgba(158, 211, 131, 0.2)' }}>
                <Radio className="w-6 h-6" style={{ color: '#9ed383' }} />
              </div>
              <span className="text-2xl font-bold" style={{ color: '#9ed383' }}>
                Live Stream View
              </span>
            </div>
            {isStreaming && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full animate-pulse" style={{ backgroundColor: 'rgba(158, 211, 131, 0.2)' }}>
                <div className="w-2 h-2 rounded-full animate-ping absolute" style={{ backgroundColor: '#9ed383' }}></div>
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: '#9ed383' }}></div>
                <span className="text-sm font-semibold" style={{ color: '#9ed383' }}>LIVE</span>
              </div>
            )}
          </div>

          {/* Video Container */}
          <div className="relative bg-black rounded-lg overflow-hidden" style={{ aspectRatio: '16/9' }}>
            <StreamComponent controls src={whipUrl} className="w-full h-full" autoplay muted={isMuted} preload="metadata"/> 
          </div> 
          {/* Controls */}
          <div className="flex flex-col sm:flex-row items-center gap-4 pt-2">
            {/* Volume Control */}
            <div className="flex items-center gap-3 flex-1 w-full sm:w-auto">
              <Button
                variant="outline"
                size="icon"
                onClick={toggleMute}
                className="h-10 w-10 shrink-0"
                style={{ borderColor: 'rgba(158, 211, 131, 0.5)' }}
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="w-5 h-5" />
                ) : (
                  <Volume2 className="w-5 h-5" />
                )}
              </Button>
              <div className="flex-1 min-w-[120px]">
                <Slider
                  value={[volume]}
                  onValueChange={handleVolumeChange}
                  max={100}
                  step={1}
                  className="w-full"
                />
              </div>
              <span className="text-sm text-muted-foreground w-12 text-right">
                {volume}%
              </span>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2 w-full sm:w-auto"> 
              <Button
                onClick={handleStop}
                className="h-10 px-6 font-bold text-white flex-1 sm:flex-none"
                style={{ backgroundColor: '#9ed383' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#8bc973';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = '#9ed383';
                }}
              >
                <Square className="w-4 h-4 mr-2 fill-current" />
                Stop Live Stream
              </Button>
            </div>
          </div>

          {/* Help Text */}
          <p className="text-xs text-center text-muted-foreground pt-2">
            You are viewing a live stream. Click "Stop Live Stream" to close this window.
          </p>
        </div>
      </Card>
    </div>
  );
}


