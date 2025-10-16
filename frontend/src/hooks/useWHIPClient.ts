import { useRef, useCallback } from 'react';

export const useWHIPClient = () => {
  const pcRef = useRef(null);
  const localStreamRef = useRef(null);
  const locationRef = useRef(null);
  const isActiveRef = useRef(false);

  const start = useCallback(async (whipUrl, videoElement) => {
    try {
      // First, check what devices are available
      const devices = await navigator.mediaDevices.enumerateDevices();
      const hasVideo = devices.some(device => device.kind === 'videoinput');
      const hasAudio = devices.some(device => device.kind === 'audioinput');

      console.log('Available devices:', { hasVideo, hasAudio });

      // Try different constraint combinations based on available devices
      let constraints = {};

      if (hasVideo && hasAudio) {
        // Both devices available - try both
        constraints = { video: true, audio: true };
      } else if (hasVideo) {
        // Only video available
        constraints = { video: true, audio: false };
      } else if (hasAudio) {
        // Only audio available
        constraints = { video: false, audio: true };
      } else {
        throw new Error('No video or audio devices found. Please connect a camera or microphone.');
      }

      localStreamRef.current = await navigator.mediaDevices.getUserMedia(constraints);
      videoElement.srcObject = localStreamRef.current;
    } catch (error) {
      console.error('Media device access error:', error);

      if (error.name === 'NotAllowedError') {
        throw new Error('Camera/microphone access denied. Please allow permissions and try again.');
      } else if (error.name === 'NotFoundError') {
        throw new Error('No camera or microphone found. Please connect a device and try again.');
      } else if (error.name === 'NotReadableError') {
        throw new Error('Camera or microphone is already in use by another application.');
      } else if (error.name === 'OverconstrainedError') {
        throw new Error('Camera does not support the requested video quality.');
      } else {
        throw new Error(`Failed to access media devices: ${error.message}`);
      }
    }

    pcRef.current = new RTCPeerConnection();

    for (const track of localStreamRef.current.getTracks()) {
      pcRef.current.addTrack(track, localStreamRef.current);
    }

    pcRef.current.onconnectionstatechange = () => {
      console.log('PC state', pcRef.current.connectionState);
    };

    const offer = await pcRef.current.createOffer();
    await pcRef.current.setLocalDescription(offer);

    const resp = await fetch(whipUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/sdp' },
      body: offer.sdp
    });

    if (!resp.ok) {
      const text = await resp.text();
      throw new Error(`WHIP server rejected offer: ${resp.status} ${text}`);
    }

    const answerSdp = await resp.text();
    await pcRef.current.setRemoteDescription({ type: 'answer', sdp: answerSdp });

    locationRef.current = resp.headers.get('location') || null;
    isActiveRef.current = true;
    console.log('Publishing started. location:', locationRef.current);
  }, []);

  const stop = useCallback(async (videoElement) => {
    try {
      if (locationRef.current) {
        await fetch(locationRef.current, { method: 'DELETE' });
      }
    } catch (e) {
      console.warn('failed to tell server to stop:', e);
    }

    if (pcRef.current) {
      pcRef.current.getSenders().forEach(s => { 
        try { 
          s.track && s.track.stop(); 
        } catch(e){} 
      });
      pcRef.current.close();
      pcRef.current = null;
    }
    
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(t => t.stop());
      localStreamRef.current = null;
    }
    
    if (videoElement) {
      videoElement.srcObject = null;
    }
    
    isActiveRef.current = false;
  }, []);

  const isActive = useCallback(() => isActiveRef.current, []);

  return { start, stop, isActive };
};
