import { useRef, useCallback } from 'react';

export const useWHEPClient = () => {
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const locationRef = useRef<string | null>(null);
  const isActiveRef = useRef<boolean>(false);
  const isStartingRef = useRef<boolean>(false);

  const start = useCallback(async (whepUrl: string, videoElement: HTMLVideoElement | null) => {
    if (isStartingRef.current) {
      throw new Error('Playback is already starting');
    }
    if (isActiveRef.current) {
      throw new Error('Playback already active');
    }

    isStartingRef.current = true;
    let pc: RTCPeerConnection | null = null;
    try {
      pc = new RTCPeerConnection();
      pcRef.current = pc;

      remoteStreamRef.current = new MediaStream();
      if (videoElement && remoteStreamRef.current) {
        (videoElement as HTMLVideoElement).srcObject = remoteStreamRef.current;
      }

      const remoteStream = remoteStreamRef.current;
      pc.ontrack = (ev: RTCTrackEvent) => {
        if (!remoteStream) return;
        if (ev.streams?.[0]) {
          ev.streams[0].getTracks().forEach((t: MediaStreamTrack) => remoteStream.addTrack(t));
        } else {
          remoteStream.addTrack(ev.track);
        }
      };

      pc.addTransceiver('video', { direction: 'recvonly' });
      pc.addTransceiver('audio', { direction: 'recvonly' });

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      const resp = await fetch(whepUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/sdp' },
        body: offer.sdp
      });

      if (!resp.ok) {
        const text = await resp.text();
        throw new Error(`WHEP server rejected offer: ${resp.status} ${text}`);
      }

      const answerSdp = await resp.text();
      await pc.setRemoteDescription({ type: 'answer', sdp: answerSdp });

      locationRef.current = resp.headers.get('location') || null;
      isActiveRef.current = true;
      console.log('WHEP playback started, location:', locationRef.current);
    } catch (err) {
      if (pc) {
        try { pc.close(); } catch {}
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
      if (locationRef.current) {
        await fetch(locationRef.current, { method: 'DELETE' });
      }
    } catch (e) { 
      console.warn(e); 
    }
    
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    
    if (remoteStreamRef.current) {
      remoteStreamRef.current.getTracks().forEach(t => t.stop());
      remoteStreamRef.current = null;
    }
    
    if (videoElement) {
      videoElement.srcObject = null;
    }
    
    isActiveRef.current = false;
  }, []);

  const isActive = useCallback(() => isActiveRef.current, []);

  return { start, stop, isActive };
};
