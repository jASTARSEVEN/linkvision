import { useState, useRef, useEffect } from 'react';
import { useWHEPClient } from '@/hooks/useWHEPClient';
import { useToast } from '@/hooks/use-toast';
import { Stream } from "@cloudflare/stream-react";
import { Play, Square, Loader2 } from 'lucide-react';

interface PlaySectionProps {
  thumbnailUrl?: string;
}

const PlaySection: React.FC<PlaySectionProps> = ({ thumbnailUrl }) => {
  const [playUrl] = useState<string>(thumbnailUrl || '');
  const [isBusy, setIsBusy] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');
  const videoRef = useRef<HTMLVideoElement>(null);
  const { start, stop, isActive } = useWHEPClient();
  const { toast } = useToast();

  const handleStartPlay = async (): Promise<void> => {
    const url = playUrl.trim();
    if (!url) {
      setError('Paste your playback (webRTCPlayback) URL from Cloudflare live input.');
      return;
    }

    setError('');
    setSuccess('');
    setIsBusy(true);

    try {
      await start(url, videoRef.current);
      toast({
        title: 'Success',
        description: 'Playback started successfully!',
      });
    } catch (e: any) {
      console.error(e);
      toast({
        title: 'Error',
        description: 'Play failed: ' + (e?.message ?? String(e)),
        variant: 'destructive',
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleStopPlay = async (): Promise<void> => {
    setError('');
    setSuccess('');
    setIsBusy(true);
    try {
      await stop(videoRef.current);
      toast({
        title: 'Success',
        description: 'Playback stopped successfully!',
      });
    } catch (e: any) {
      console.error(e);
      setError('Failed to stop playback: ' + (e?.message ?? String(e)));
    } finally {
      setIsBusy(false);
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
      stop(videoRef.current);
    };
  }, []);

  return (
    <section className="flex flex-1 h-full">
      <div className="row relative mt-2 flex-1">
        <div className="relative w-full h-full flex">
        <Stream controls src="ff447c12aa340b1b4edd1f667f3703a7" />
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

      {error && <div className="error text-red-500 text-sm mt-2">{error}</div>}
      {success && <div className="success text-green-500 text-sm mt-2">{success}</div>}
    </section>
  );
};

export default PlaySection;
