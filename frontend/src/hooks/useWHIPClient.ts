import { useRef, useCallback } from 'react';

export const useWHIPClient = () => {
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const locationRef = useRef<string | null>(null);
  const isActiveRef = useRef(false);

  const start = useCallback(async (whipUrl: string, videoElement: HTMLVideoElement) => {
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
    } catch (error: any) {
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

    if (localStreamRef.current) {
      for (const track of localStreamRef.current.getTracks()) {
        if (pcRef.current) {
          pcRef.current.addTrack(track, localStreamRef.current);
        }
      }
    }

    if (pcRef.current) {
      pcRef.current.onconnectionstatechange = () => {
        console.log('PC state', pcRef.current?.connectionState);
      };
    }

    if (!pcRef.current) return;

    console.log('Starting WHIP stream with URL:', whipUrl);
    const offer = await pcRef.current.createOffer();
    await pcRef.current.setLocalDescription(offer);

    console.log('Sending WHIP POST request to:', whipUrl);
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
    if (pcRef.current) {
      await pcRef.current.setRemoteDescription({ type: 'answer', sdp: answerSdp });
    }

    const locationHeader = resp.headers.get('location');
    locationRef.current = locationHeader || null;
    isActiveRef.current = true;
    console.log('Publishing started. location:', locationRef.current);
  }, []);

  const stop = useCallback(async (videoElement: HTMLVideoElement) => {
    try {
      if (locationRef.current) {
        console.log('Stopping WHIP stream at location:', locationRef.current);
        await fetch(locationRef.current, { method: 'DELETE' });
        console.log('Successfully sent DELETE request to stop stream');
      } else {
        console.warn('No location header available - stream may not have been started properly');
      }
    } catch (e) {
      console.warn('Failed to tell server to stop:', e);
    }

    if (pcRef.current) {
      pcRef.current.getSenders().forEach((s: RTCRtpSender) => { 
        try { 
          s.track && s.track.stop(); 
        } catch(e){} 
      });
      pcRef.current.close();
      pcRef.current = null;
    }
    
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t: MediaStreamTrack) => t.stop());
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
