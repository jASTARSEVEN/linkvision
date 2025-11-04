import { useRef, useCallback } from 'react';

export const useWHEPClient = () => {
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const locationRef = useRef<string | null>(null);
  const isActiveRef = useRef<boolean>(false);
  const isStartingRef = useRef<boolean>(false);

  const start = useCallback(async (whepUrl: string, videoElement: HTMLVideoElement | null) => {
    if (isStartingRef.current) {
      console.warn('Playback start already in progress');
      return;
    }
    if (isActiveRef.current) {
      console.warn('Playback already active');
      return;
    }

    isStartingRef.current = true;

    let pc: RTCPeerConnection | null = null;

    try {
      pc = new RTCPeerConnection();
      pcRef.current = pc;

      // Set up media stream
      const remoteStream = new MediaStream();
      remoteStreamRef.current = remoteStream;

      if (videoElement) {
        videoElement.srcObject = remoteStream;
      }

      // Handle remote track
      pc.ontrack = (ev: RTCTrackEvent) => {
        const stream = ev.streams?.[0];
        if (stream) {
          stream.getTracks().forEach((t: MediaStreamTrack) => {
            if (!remoteStream.getTracks().includes(t)) {
              remoteStream.addTrack(t);
            }
          });
        } else {
          if (!remoteStream.getTracks().includes(ev.track)) {
            remoteStream.addTrack(ev.track);
          }
        }
      };

      // Receive both audio and video
      pc.addTransceiver('video', { direction: 'recvonly' });
      pc.addTransceiver('audio', { direction: 'recvonly' });

      // Offer → Answer handshake
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      const resp = await fetch(whepUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/sdp', 'Accept': 'application/sdp' },
        body: offer.sdp,
      });

      if (!resp.ok) {
        const text = await resp.text();
        throw new Error(`WHEP server rejected offer: ${resp.status} ${text}`);
      }

      const answerSdp = await resp.text();
      await pc.setRemoteDescription({ type: 'answer', sdp: answerSdp });

      // Store playback location (for later DELETE)
      locationRef.current = resp.headers.get('location') || null;
      isActiveRef.current = true;

      console.log('✅ WHEP playback started:', locationRef.current);
    } catch (err) {
      console.error('❌ WHEP start failed:', err);

      if (pc) {
        try {
          pc.close();
        } catch {}
      }

      pcRef.current = null;
      remoteStreamRef.current = null;
      isActiveRef.current = false;

      throw err;
    } finally {
      isStartingRef.current = false;
    }
  }, []);

  const stop = useCallback(async (videoElement: HTMLVideoElement | null) => {

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: false, audio: false });
      if (videoElement) {
        videoElement.srcObject = stream;
      } 
      stream.getTracks().forEach(track => track.stop()); 
    } catch (e) {
      console.warn('Failed to tell server to stop:', e);
    }
 
    
    if (pcRef.current) {
      try {
        pcRef.current.close();
      } catch {}
      pcRef.current = null;
    }

    if (remoteStreamRef.current) {
      // remoteStreamRef.current.getTracks().forEach((t) => t.stop());
      remoteStreamRef.current = null; 
    }
 
    if (videoElement) {
      videoElement.srcObject = null;  
    }
    isActiveRef.current = false;
    console.log('🛑 WHEP playback stopped');
  }, []); 

  const isActive = useCallback(() => isActiveRef.current, []);

  return { start, stop, isActive };
};
