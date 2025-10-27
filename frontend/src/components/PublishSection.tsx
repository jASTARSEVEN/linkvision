import React, { useState, useRef } from 'react';
import { useWHIPClient } from '@/hooks/useWHIPClient';
import { Play, Square, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

type PublishSectionProps = { thumbnailUrl: string };

const PublishSection: React.FC<PublishSectionProps> = ({ thumbnailUrl }) => {
  const { start, stop, isActive } = useWHIPClient();
  const [publishUrl] = useState<string>(thumbnailUrl);
  const [isPublishing, setIsPublishing] = useState<boolean>(false);
  const [isStopping, setIsStopping] = useState<boolean>(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const { toast } = useToast();

  // Debug logging
  console.log('PublishSection rendered with thumbnailUrl:', thumbnailUrl);
  console.log('publishUrl state:', publishUrl);
  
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
        toast({
          title: "Success",
          description: "Publishing started successfully!",
        });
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
        toast({
          title: "Success",
          description: "Publishing stopped successfully!",
        });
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
        <div
          style={{ 
            bottom: '16px',
            left: '16px',
            right: '16px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          {/* Text on the left */}
          <div
            style={{
              fontSize: '2rem',
              fontWeight: '500'
            }}
          >
            WebRTC Streaming
          </div>

          {/* Button on the right */}
          <button
            id="toggle-publish"
            onClick={isActive() ? handleStopPublish : handleStartPublish}
            disabled={isPublishing || isStopping}
            aria-label={isActive() ? 'Stop publishing' : 'Start publishing'}
            style={{
              padding: '8px 16px',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: isActive() ? 'rgba(239, 68, 68, 0.9)' : 'rgba(34, 197, 94, 0.9)',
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
                Processing...
              </>
            ) : isStopping ? (
              <>
                <Loader2 size={16} className="animate-spin mr-2" />
                Stopping...
              </>
            ) : isActive() ? (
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
        <div style={{ 
          position: 'relative', 
          width: '10rem',
          marginTop: '16px',
          borderRadius: '8px',
          overflow: 'hidden',
          backgroundColor: '#000'
        }}>
          <video
            ref={videoRef}
            id="localVideo"
            autoPlay
            muted
            playsInline
            style={{ width: '100%', height: '5rem'}}
          />
        </div>
      </div>

      {/* {error && <div className="error">{error}</div>} */}
      {/* {success && <div className="success">{success}</div>} */}
    </section>
  );
};

export default PublishSection;
