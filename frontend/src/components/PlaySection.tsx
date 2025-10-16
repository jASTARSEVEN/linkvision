import { useState, useRef } from 'react';
import { useWHEPClient } from '../hooks/useWHEPClient.ts';
import { Button } from '@/components/ui/button';
import { Play, Pause } from 'lucide-react';
interface PlaySectionProps {
  thumbnailUrl?: string;
}

const PlaySection: React.FC<PlaySectionProps> = ({ thumbnailUrl }) => {
  const [playUrl, setPlayUrl] = useState<string>(thumbnailUrl || '');
  const [isBusy, setIsBusy] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');
  const videoRef = useRef<HTMLVideoElement>(null);
  const { start, stop, isActive } = useWHEPClient();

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
      setSuccess('Playback started successfully!');
    } catch (e) {
      console.error(e);
      setError('Play failed: ' + e.message);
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
      setSuccess('Playback stopped successfully!');
    } catch (e) {
      console.error(e);
      setError('Failed to stop playback: ' + e.message);
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <section> 
      <div style={{ marginTop: '8px', width: '100%' }}>
        <video
          style={{ width: '100%', height: '100%' }}
          ref={videoRef}
          id="remoteVideo"
          autoPlay
          playsInline
          controls
        />
        <div style={{ marginTop: '2rem', display: 'flex', gap: '1rem', justifyContent: 'space-around' }}>
          <Button
            size="icon"
            id="toggle-play"
            onClick={isActive() ? handleStopPlay : handleStartPlay}
            disabled={isBusy}
            aria-label={isActive() ? 'Pause' : 'Play'}
          >
            {isActive() ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </Button>
          {/* <Button
            id="start-play"
            onClick={handleStartPlay}
            disabled={isPlaying || isActive()}
          >
            {isPlaying ? 'Starting...' : 'Start playing'}
          </Button> */}
          {/* <Button
            id="stop-play"
            onClick={handleStopPlay}
            disabled={!isActive()}
          >
            <Pause className="w-4 h-4" />
          </Button> */}
        </div>
      </div>
      
      {error && <div className="error">{error}</div>}
      {success && <div className="success">{success}</div>}
    </section>
  );
};

export default PlaySection;
