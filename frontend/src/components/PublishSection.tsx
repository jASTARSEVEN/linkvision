import React, { useState, useRef } from 'react';
import { useWHIPClient } from '@/hooks/useWHIPClient';
import { Play, Square, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

type PublishSectionProps = { thumbnailUrl: string };

const PublishSection: React.FC<PublishSectionProps> = ({ thumbnailUrl }) => {
  const { start, stop, isActive } = useWHIPClient();
  const [publishUrl] = useState<string>(thumbnailUrl);
  const [isPublishing, setIsPublishing] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');
  const videoRef = useRef<HTMLVideoElement>(null);
  const { toast } = useToast();
  
  const handleStartPublish = async (): Promise<void> => {
    setError('');
    setSuccess('');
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
      toast({
        title: "Error",
        description: 'Publish failed: ' + (e?.message ?? String(e)),
        variant: "destructive",
      }); 
    } finally {
      setIsPublishing(false);
    }
  };

  const handleStopPublish = async (): Promise<void> => {
    setError('');
    setSuccess('');
    try {
      if (videoRef.current) {
        await stop(videoRef.current);
        setSuccess('Publishing stopped successfully!');
      }
    } catch (e: any) {
      console.error(e);
      setError('Failed to stop publishing: ' + (e?.message ?? String(e)));
    }
  };

  return (
    <section>
      <div className="row relative" style={{ marginTop: '8px' }}>
        <div style={{ position: 'relative', width: '100%' }}>
          <video
            ref={videoRef}
            id="localVideo"
            autoPlay
            muted
            playsInline
            style={{ width: '100%', height: 'auto', display: 'block' }}
          />
        </div>
        <button
            id="toggle-publish"
            onClick={isActive() ? handleStopPublish : handleStartPublish}
            disabled={isPublishing}
            aria-label={isActive() ? 'Stop publishing' : 'Start publishing'}
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: '64px',
              height: '64px',
              borderRadius: '9999px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'rgba(0,0,0,0.55)',
              color: '#fff',
              border: '1px solid rgba(255,255,255,0.2)',
              boxShadow: '0 4px 12px rgba(0,0,0,0.25)',
              cursor: isPublishing ? 'not-allowed' : 'pointer'
            }}
          >
            {isPublishing ? (
              <Loader2 size={28} className="animate-spin" />
            ) : isActive() ? (
              <Square size={28} />
            ) : (
              <Play size={28} />
            )}
          </button>
      </div>

      {error && <div className="error">{error}</div>}
      {/* {success && <div className="success">{success}</div>} */}
    </section>
  );
};

export default PublishSection;
