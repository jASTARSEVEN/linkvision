import { useState, useRef } from 'react';
import { useWHIPClient } from '../hooks/useWHIPClient';

const PublishSection = () => {
  const [publishUrl, setPublishUrl] = useState('');
  const [isPublishing, setIsPublishing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const videoRef = useRef(null);
  const { start, stop, isActive } = useWHIPClient();

  const handleStartPublish = async () => {
    const url = publishUrl.trim();
    if (!url) {
      setError('Paste your publish (webRTC) URL from Cloudflare live input.');
      return;
    }

    setError('');
    setSuccess('');
    setIsPublishing(true);

    try {
      await start(url, videoRef.current);
      setSuccess('Publishing started successfully!');
    } catch (e) {
      console.error(e);
      setError('Publish failed: ' + e.message);
    } finally {
      setIsPublishing(false);
    }
  };

  const handleStopPublish = async () => {
    setError('');
    setSuccess('');
    
    try {
      await stop(videoRef.current);
      setSuccess('Publishing stopped successfully!');
    } catch (e) {
      console.error(e);
      setError('Failed to stop publishing: ' + e.message);
    }
  };

  return (
    <section>
      <h2>Publish (WHIP)</h2>
      <div>
        <label>Publish URL (webRTC from live input):</label>
        <input
          id="publish-url"
          type="text"
          placeholder="https://customer-.../webRTC/publish"
          value={publishUrl}
          onChange={(e) => setPublishUrl(e.target.value)}
          disabled={isActive()}
        />
      </div>
      
      <div className="row" style={{ marginTop: '8px' }}>
        <video
          ref={videoRef}
          id="localVideo"
          autoPlay
          muted
          playsInline
        />
        <div className="col">
          <button
            id="start-publish"
            onClick={handleStartPublish}
            disabled={isPublishing || isActive()}
          >
            {isPublishing ? 'Starting...' : 'Start publishing'}
          </button>
          <button
            id="stop-publish"
            onClick={handleStopPublish}
            disabled={!isActive()}
          >
            Stop publishing
          </button>
        </div>
      </div>
      
      {error && <div className="error">{error}</div>}
      {success && <div className="success">{success}</div>}
    </section>
  );
};

export default PublishSection;
