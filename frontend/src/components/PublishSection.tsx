import React, { useState, useRef, useEffect } from 'react';
import { useWHIPClient } from '@/hooks/useWHIPClient';
import { Play, Square, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { api } from '@/lib/api';

type PublishSectionProps = { thumbnailUrl: string, uid: string, tenantId?: number };

const PublishSection: React.FC<PublishSectionProps> = ({ thumbnailUrl, uid, tenantId }) => {
  const { start, stop, isActive } = useWHIPClient();
  console.log('uid: input_uid', uid);
  const [publishUrl] = useState<string>(thumbnailUrl);
  const [isPublishing, setIsPublishing] = useState<boolean>(false);
  const [isStopping, setIsStopping] = useState<boolean>(false);
  const [outputStreamStatus, setOutputStreamStatus] = useState<boolean | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const { toast } = useToast();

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

  // Turn off camera and microphone when isActive() becomes false
  // useEffect(() => {
  //   const active = isActive() || outputStreamStatus;
  //   if (!active && videoRef.current?.srcObject) {
  //     const stream = videoRef.current.srcObject as MediaStream;
  //     if (stream) {
  //       stream.getTracks().forEach((track: MediaStreamTrack) => {
  //         track.stop();
  //         console.log('Stopped track:', track.kind);
  //       });
  //       videoRef.current.srcObject = null;
  //       console.log('Camera and microphone turned off because isActive() is false');
  //     }
  //   }
  // }, [isActive, outputStreamStatus]);

  // Debug logging
  // console.log('PublishSection rendered with thumbnailUrl:', thumbnailUrl);
  // console.log('publishUrl state:', publishUrl);
  console.log('isActive: streaming status', outputStreamStatus);
  console.log('outputStreamStatus from backend:', outputStreamStatus);
  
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
    setOutputStreamStatus(false)
    setIsStopping(true);
    try {
      if (videoRef.current) {
        await stop(videoRef.current);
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
      <div className="row relative" style={{ marginTop: '8px' }}>
        

        {/* Control section with text and button */}
        
        <div style={{ 
          position: 'relative', 
          width: '16rem',
          height: '9rem', // 16:9 height for 10rem width
          overflow: 'hidden',
          backgroundColor: '#000',
          margin: "auto",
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
              display: 'block'
            }}
          />
        </div>
        <div
          style={{ 
            bottom: '16px',
            left: '16px',
            right: '16px',
            display: 'flex',
            marginTop: '1rem',
            justifyContent: 'space-between',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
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
          <button
            id="toggle-publish"
            onClick={(outputStreamStatus || isActive()) ? handleStopPublish : handleStartPublish}
            disabled={isPublishing || isStopping}
            aria-label={(outputStreamStatus || isActive())? 'Stop publishing' : 'Start publishing'}
            style={{
              padding: '8px 16px',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: (outputStreamStatus || isActive()) ? 'rgba(239, 68, 68, 0.9)' : 'rgba(34, 197, 94, 0.9)',
              color: '#fff',
              border: '1px solid rgba(255,255,255,0.2)',
              boxShadow: '0 4px 12px rgba(0,0,0,0.25)',
              cursor: (isPublishing || isStopping) ? 'not-allowed' : 'pointer',
              fontSize: '14px',
              fontWeight: '500',
              minWidth: '80px'
            }}
          >
            {isPublishing ? (
              <>
                <Loader2 size={16} className="animate-spin mr-2" /> 
              </>
            ) : isStopping ? (
              <>
                <Loader2 size={16} className="animate-spin mr-2" />
                Stopping...
              </>
            ) : (outputStreamStatus || isActive()) ? (
              <>
                <Square size={16} className="mr-2" />
                Stop
              </>
            ) : (
              <>
                <Play size={16} className="mr-2" />
                Start
              </>
            )}
          </button>
        </div>
      </div>

      {/* {error && <div className="error">{error}</div>} */}
      {/* {success && <div className="success">{success}</div>} */}
    </section>
  );
};

export default PublishSection;
