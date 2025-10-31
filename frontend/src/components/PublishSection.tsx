import React, { useState, useRef, useEffect } from 'react';
import { useWHIPClient } from '@/hooks/useWHIPClient';
import { Play, Square, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';

type PublishSectionProps = { thumbnailUrl: string, uid: string, tenantId?: number };

const PublishSection: React.FC<PublishSectionProps> = ({ thumbnailUrl, uid, tenantId }) => {
  const { start, stop, isActive } = useWHIPClient();
  const [publishUrl] = useState<string>(thumbnailUrl);
  const [isPublishing, setIsPublishing] = useState<boolean>(false);
  const [isStopping, setIsStopping] = useState<boolean>(false);
  const [outputStreamStatus, setOutputStreamStatus] = useState<boolean | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const { toast } = useToast();

  const [user, setUser] = useState<any | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  
  useEffect(() => {
    const getUser = async () => {
      const user = await api.getCurrentUser();
      setUser(user);
    }
    getUser();
  }, []);
  
  // Fetch output stream status on mount/refresh
  useEffect(() => {
    const fetchOutputStreamStatus = async () => {
      if (!uid || !tenantId) {
        console.log('Missing uid or tenantId, skipping status fetch');
        return;
      }

      try {
        const outputStream = await api.getOutputStreamByTenantInput(tenantId, uid);
        if (outputStream && typeof outputStream.status === 'boolean') {
          setOutputStreamStatus(outputStream.status);
          if (outputStream.status) {
            handleStartPublish();
          }  
          console.log('Fetched output stream status:', outputStream.status);
        }
      } catch (error: any) {
        // handleStopPublish()
        // Output stream might not exist yet, which is fine
        console.log('Could not fetch output stream status:', error?.message || error);
        setOutputStreamStatus(null);
      }
    };

    fetchOutputStreamStatus();
  }, [uid, tenantId]); 
  
  // WebSocket connection setup
  useEffect(() => {
    const userId = user?.id;
    if (!userId) {
      console.log('User not loaded yet, skipping WebSocket connection');
      return;
    }

    // Don't reconnect if we already have a connection
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      console.log('WebSocket already connected, skipping new connection');
      return;
    }

    const getWebSocketUrl = () => {
      if (import.meta.env.VITE_WS_URL) {
        return `${import.meta.env.VITE_WS_URL}/${userId}`;
      }
      const apiUrl = import.meta.env.VITE_API_URL || `https://${window.location.host}/api/v1`;
      // Convert http:// to ws:// and https:// to wss://, then remove /api/v1
      const wsUrl = apiUrl
        .replace('https://', 'wss://')
        .replace('http://', 'ws://')
        .replace('/api/v1', '');
      return `${wsUrl}/ws/user/${userId}`;
    };

    const wsUrl = getWebSocketUrl();
    console.log('Connecting to WebSocket:', wsUrl);
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log('🟢 WebSocket connected');
    };

    ws.onerror = (error) => {
      console.error('❌ WebSocket error:', error);
    };

    ws.onclose = () => {
      console.log('🔴 WebSocket disconnected');
      wsRef.current = null;
    };

    // Cleanup on unmount or when userId changes
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [user?.id]);

  const handleStartPublish = async (): Promise<void> => {
    if (!publishUrl) {
      toast({
        title: "Error",
        description: "WebRTC URL is not available. Please check your stream configuration.",
        variant: "destructive",
      });
      return;
    }

    setIsPublishing(true);
    try {
      if (videoRef.current) {
        await start(publishUrl, videoRef.current);
        
        // Update outputStream status to true after successful start
        if (tenantId && uid) {
          try {
            const outputStream = await api.getOutputStreamByTenantInput(tenantId, uid); 
            if (outputStream && outputStream.id) {
              await api.updateOutputStream(outputStream.id, { status: true , socketData: "user"});
              setOutputStreamStatus(true);
              console.log('Output stream status updated to true');
            }
          } catch (updateError: any) {
            console.error('Failed to update output stream status:', updateError?.message || updateError);
            // Don't throw here - the publish was successful, status update is just a bonus
          }
        }
        // toast({
        //   title: "Success",
        //   description: "Publishing started successfully!",
        // });
      }
    } catch (e: any) {
      console.error(e);
      // toast({
      //   title: "Error",
      //   description: 'Publish failed: ',// + (e?.message ?? String(e)),
      //   variant: "destructive",
      // });
    } finally {
      setIsPublishing(false);
    }
  };

  const handleStopPublish = async (): Promise<void> => {
    setIsStopping(true);
    try {
      if (videoRef.current) {
        await stop(videoRef.current); 
        videoRef.current.srcObject = null;
        
        // Update outputStream status to false after successful stop
        if (tenantId && uid) {
          try {
            const outputStream = await api.getOutputStreamByTenantInput(tenantId, uid);
            if (outputStream && outputStream.id) {
              await api.updateOutputStream(outputStream.id, { status: false, socketData: "user" });
              setOutputStreamStatus(false);
              console.log('Output stream status updated to false');
            }
          } catch (updateError: any) {
            console.error('Failed to update output stream status:', updateError?.message || updateError);
            // Don't throw here - the stop was successful, status update is just a bonus
          }
        }
        // toast({
        //   title: "Success",
        //   description: "Publishing stopped successfully!",
        // });
      }
    } catch (e: any) {
      console.error(e);
      // toast({
      //   title: "Error",
      //   description: 'Stop failed: ',// + (e?.message ?? String(e)),
      //   variant: "destructive",
      // });
    } finally {
      setIsStopping(false);
    }
  };

  return (
    <section>
      <div className="row relative">
        

        {/* Control section with text and button */}
        
        <div style={{ 
          position: 'relative', 
          width: '16rem',
          height: '9rem', // 16:9 height for 10rem width
          overflow: 'hidden',
          backgroundColor: '#000', 
          display: 'none'
        }}>
          <video
            ref={videoRef}
            id="localVideo"
            autoPlay
            muted
            playsInline
            style={{ 
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              display: 'none'
            }}
          />
        </div>
        <div>
          {/* Text on the left */}
          {/* <div
            style={{
              fontSize: '1rem',
              fontWeight: '500'
            }}
          >
            WebRTC Streaming
          </div> */}

          {/* Button on the right */}
          <Button
            id="toggle-publish"
            size="icon"
            variant="secondary"
            className="h-9 w-9 md:h-10 md:w-10"
            onClick={(outputStreamStatus || isActive()) ? handleStopPublish : handleStartPublish}
            disabled={isPublishing || isStopping} 
          >
            {isPublishing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isStopping ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (outputStreamStatus || isActive()) ? (
              <Square className="w-4 h-4" />
            ) : (
              <Play className="w-4 h-4" />
            )}
          </Button>
        </div>
      </div>

      {/* {error && <div className="error">{error}</div>} */}
      {/* {success && <div className="success">{success}</div>} */}
    </section>
  );
};

export default PublishSection;
