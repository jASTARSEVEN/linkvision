import { useRef, useCallback, useState } from 'react';

export interface BroadcastConfig {
  streamName: string;
  sourceType: 'camera' | 'screen' | 'camera+screen';
  videoDeviceId?: string;
  audioDeviceId?: string;
}

export const useWHIPClient = () => {
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const resourceUrlRef = useRef<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getMediaStream = useCallback(async (config: BroadcastConfig): Promise<MediaStream> => {
    const constraints: MediaStreamConstraints = {
      audio: config.audioDeviceId 
        ? { deviceId: { exact: config.audioDeviceId } }
        : true,
      video: config.videoDeviceId
        ? { deviceId: { exact: config.videoDeviceId }, width: 1920, height: 1080 }
        : { width: 1920, height: 1080 }
    };

    if (config.sourceType === 'screen') {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: { width: 1920, height: 1080 },
        audio: true
      });
      
      // Add microphone audio if display audio not available
      if (!displayStream.getAudioTracks().length) {
        const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        audioStream.getAudioTracks().forEach(track => displayStream.addTrack(track));
      }
      return displayStream;
    }

    if (config.sourceType === 'camera+screen') {
      const [cameraStream, displayStream] = await Promise.all([
        navigator.mediaDevices.getUserMedia(constraints),
        navigator.mediaDevices.getDisplayMedia({ video: true, audio: false })
      ]);
      
      // Combine streams - use display video + camera audio
      const combinedStream = new MediaStream();
      displayStream.getVideoTracks().forEach(track => combinedStream.addTrack(track));
      cameraStream.getAudioTracks().forEach(track => combinedStream.addTrack(track));
      
      // Store camera for cleanup
      cameraStream.getVideoTracks().forEach(track => track.stop());
      
      return combinedStream;
    }

    // Default: camera
    return navigator.mediaDevices.getUserMedia(constraints);
  }, []);

  const start = useCallback(async (whipUrl: string, config: BroadcastConfig) => {
    if (isStreaming) {
      console.warn('Already streaming');
      return;
    }

    setError(null);
    let pc: RTCPeerConnection | null = null;

    try {
      // Get media stream based on config
      const localStream = await getMediaStream(config);
      localStreamRef.current = localStream;

      // Create peer connection
      pc = new RTCPeerConnection({
        iceServers: [{ urls: 'stun:stun.cloudflare.com:3478' }]
      });
      pcRef.current = pc;

      // Add tracks to peer connection
      localStream.getTracks().forEach(track => {
        pc!.addTrack(track, localStream);
      });

      // Create and set local offer
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      // Wait for ICE gathering
      await new Promise<void>((resolve) => {
        if (pc!.iceGatheringState === 'complete') {
          resolve();
        } else {
          pc!.onicegatheringstatechange = () => {
            if (pc!.iceGatheringState === 'complete') resolve();
          };
        }
      });

      // Send offer to WHIP endpoint
      const response = await fetch(whipUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/sdp',
        },
        body: pc.localDescription?.sdp,
      });

      if (!response.ok) {
        throw new Error(`WHIP server error: ${response.status}`);
      }

      // Store resource URL for later DELETE
      resourceUrlRef.current = response.headers.get('Location') || whipUrl;

      // Set remote answer
      const answerSdp = await response.text();
      await pc.setRemoteDescription({ type: 'answer', sdp: answerSdp });

      setIsStreaming(true);
      console.log('✅ WHIP broadcast started:', config.streamName);

    } catch (err) {
      console.error('❌ WHIP start failed:', err);
      setError(err instanceof Error ? err.message : 'Failed to start broadcast');
      
      if (pc) pc.close();
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(t => t.stop());
      }
      pcRef.current = null;
      localStreamRef.current = null;
      
      throw err;
    }
  }, [isStreaming, getMediaStream]);

  const stop = useCallback(async () => {
    // Stop all tracks
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => track.stop());
      localStreamRef.current = null;
    }

    // Close peer connection
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }

    // Notify server to end stream
    if (resourceUrlRef.current) {
      try {
        await fetch(resourceUrlRef.current, { method: 'DELETE' });
      } catch (e) {
        console.warn('Failed to notify server of stream end:', e);
      }
      resourceUrlRef.current = null;
    }

    setIsStreaming(false);
    console.log('🛑 WHIP broadcast stopped');
  }, []);

  const getPreviewStream = useCallback(() => localStreamRef.current, []);

  return { 
    start, 
    stop, 
    isStreaming, 
    error, 
    getPreviewStream 
  };
};