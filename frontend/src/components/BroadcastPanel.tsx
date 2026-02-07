import { useState, useEffect, forwardRef, useImperativeHandle } from 'react';
import { useWHIPClient } from '@/hooks/useWHIPClient';
import type { BroadcastConfig } from '@/hooks/useWHIPClient';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { 
  Video, 
  Monitor, 
  Radio,
  Square,
  Mic,
  Camera,
  AlertCircle,
  Loader2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Stream as StreamComponent } from "@cloudflare/stream-react";
import { api } from '@/lib/api';

interface BroadcastPanelProps {
  whipUrl: string;
  streamId?: number;
  onStreamStart?: () => void;
  onStreamEnd?: () => void;
}

export interface BroadcastPanelRef {
  stopStreaming: () => Promise<void>;
  isStreaming: boolean;
}

export const BroadcastPanel = forwardRef<BroadcastPanelRef, BroadcastPanelProps>(({
  whipUrl,
  streamId,
  onStreamStart,
  onStreamEnd
}, ref) => { 
  const { start, stop, isStreaming, error } = useWHIPClient();
  
  const [sourceType, setSourceType] = useState<'camera' | 'screen' | 'camera+screen'>('camera');
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedVideoDevice, setSelectedVideoDevice] = useState<string>('');
  const [selectedAudioDevice, setSelectedAudioDevice] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [isRequestingPermission, setIsRequestingPermission] = useState(false);
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [permissionError, setPermissionError] = useState<string>('');
  const [streamPlaybackId, setStreamPlaybackId] = useState<string>('');
  // Volume controls for embedded viewer
  const [volume, setVolume] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const [previousVolume, setPreviousVolume] = useState(100);

  // Expose stop method and streaming state via ref
  useImperativeHandle(ref, () => ({
    stopStreaming: async () => {
      await handleStopBroadcast();
    },
    isStreaming
  }));

  // Automatically request device access when camera mode is active
  useEffect(() => {
    if (sourceType === 'camera' && !permissionGranted && !isStreaming) {
      requestDeviceAccess();
    }
  }, [sourceType]);

  // Request device access and enumerate devices
  const requestDeviceAccess = async () => {
    setPermissionError('');
    setIsRequestingPermission(true);
    
    try {
      // Request permission and get a stream
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: true, 
        audio: true 
      });
      
      // Now enumerate devices - labels will be populated after permission
      const deviceList = await navigator.mediaDevices.enumerateDevices();
      setDevices(deviceList);
      
      const videoDevices = deviceList.filter(d => d.kind === 'videoinput');
      const audioDevices = deviceList.filter(d => d.kind === 'audioinput');
      
      if (videoDevices.length) setSelectedVideoDevice(videoDevices[0].deviceId);
      if (audioDevices.length) setSelectedAudioDevice(audioDevices[0].deviceId);
      
      setPermissionGranted(true);
      
      // Stop the temporary stream (we'll get a new one when actually streaming)
      stream.getTracks().forEach(track => track.stop());
    } catch (err: any) {
      console.error('Failed to get device access:', err);
      setPermissionGranted(false);
      
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setPermissionError('Camera and microphone access was denied. Please grant permission to continue.');
      } else if (err.name === 'NotFoundError') {
        setPermissionError('No camera or microphone found on this device.');
      } else {
        setPermissionError('Failed to access camera and microphone. Please try again.');
      }
    } finally {
      setIsRequestingPermission(false);
    }
  };

  const extractStreamId = (url: string): string | null => {
    // Extract the last hex-like block before /webRTC/publish
    const regex = /([a-fA-F0-9]{32,})\/webRTC\/publish$/;
    const match = url.match(regex);
    return match ? match[1] : null;
  }

  const handleStartBroadcast = async () => { 
    const config: BroadcastConfig = {
      streamName: "test",
      sourceType,
      videoDeviceId: selectedVideoDevice,
      audioDeviceId: selectedAudioDevice
    };

    setIsLoading(true);
    
    try {
      // Start broadcast - shows getDisplayMedia() dialog for screen share
      await start(whipUrl, config);
      // Wait before proceeding to avoid race condition
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Extract the stream ID for embedded playback
      const playbackId = extractStreamId(whipUrl) || "";
      setStreamPlaybackId(playbackId);
      onStreamStart?.();
      
    } catch (err) {
      console.error('Failed to start broadcast:', err);
      // Error is already handled and displayed by useWHIPClient hook
    } finally {
      setIsLoading(false);
    }
  };

  const handleStopBroadcast = async () => {
    await stop();
    setStreamPlaybackId('');
    
    // Delete the stream when stopping
    if (streamId) {
      try {
        await api.deleteStream(streamId);
        console.log('✅ Stream deleted successfully');
      } catch (error) {
        console.error('❌ Failed to delete stream:', error);
      }
    }
    
    onStreamEnd?.();
  };

  // Volume controls for embedded viewer
  const handleVolumeChange = (value: number[]) => {
    const newVolume = value[0];
    setVolume(newVolume);
    
    const videoElement = document.querySelector('video');
    if (videoElement) {
      videoElement.volume = newVolume / 100;
    }
    
    if (newVolume > 0 && isMuted) {
      setIsMuted(false);
      setPreviousVolume(newVolume);
      if (videoElement) {
        videoElement.muted = false;
      }
    } else if (newVolume === 0 && !isMuted) {
      setIsMuted(true);
      if (videoElement) {
        videoElement.muted = true;
      }
    } else if (!isMuted && newVolume > 0) {
      setPreviousVolume(newVolume);
    }
  };

  const toggleMute = () => {
    const newMutedState = !isMuted;
    setIsMuted(newMutedState);
    
    const videoElement = document.querySelector('video');
    if (videoElement) {
      videoElement.muted = newMutedState;
    }
    
    if (newMutedState) {
      if (volume > 0) {
        setPreviousVolume(volume);
      }
      setVolume(0);
      if (videoElement) {
        videoElement.volume = 0;
      }
    } else {
      const restoreVolume = previousVolume > 0 ? previousVolume : 100;
      setVolume(restoreVolume);
      if (videoElement) {
        videoElement.volume = restoreVolume / 100;
      }
    }
  };
  
  // Check if screen sharing is supported (not available on mobile browsers)
  const isScreenShareSupported = typeof navigator.mediaDevices?.getDisplayMedia === 'function';

  const videoDevices = devices.filter(d => d.kind === 'videoinput');
  const audioDevices = devices.filter(d => d.kind === 'audioinput');

  return (
    <Card className="w-full max-w-2xl mx-auto shadow-xl border-2 transition-all duration-300 hover:shadow-2xl" style={{ borderColor: '#9ed383' }}>
      <CardHeader className="space-y-4 pb-4">
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg`} style={{ backgroundColor: 'rgba(158, 211, 131, 0.2)' }}>
              <Radio className={`w-6 h-6 ${isStreaming ? 'animate-pulse' : ''}`} style={{ color: '#9ed383' }} />
            </div>
            <span className="text-2xl font-bold" style={{ color: '#9ed383' }}>
              Live Stream
            </span>
          </div>
          {isStreaming && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full animate-pulse" style={{ backgroundColor: 'rgba(158, 211, 131, 0.2)' }}>
              <div className="w-2 h-2 rounded-full animate-ping absolute" style={{ backgroundColor: '#9ed383' }}></div>
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: '#9ed383' }}></div>
              <span className="text-sm font-semibold" style={{ color: '#9ed383' }}>LIVE</span>
            </div>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">

        {/* Source Type Selection */}
        <div className="space-y-3">
          <Label className="text-base font-semibold flex items-center gap-2">
            <Monitor className="w-4 h-4" style={{ color: '#9ed383' }} />
            Select Source
          </Label>
          <div className={`grid ${isScreenShareSupported ? 'grid-cols-2' : 'grid-cols-1'} gap-3`}>
            <Button
              variant={sourceType === 'camera' ? 'default' : 'outline'}
              onClick={() => setSourceType('camera')}
              disabled={isStreaming}
              className={`flex items-center gap-2 transition-all duration-200 ${
                sourceType === 'camera' 
                  ? 'shadow-lg scale-105' 
                  : 'hover:scale-105'
              }`}
              style={sourceType === 'camera' ? { 
                backgroundColor: '#9ed383',
                color: 'white'
              } : {
                borderColor: 'rgba(158, 211, 131, 0.5)'
              }}
              onMouseEnter={(e) => {
                if (sourceType !== 'camera') {
                  e.currentTarget.style.borderColor = '#9ed383';
                }
              }}
              onMouseLeave={(e) => {
                if (sourceType !== 'camera') {
                  e.currentTarget.style.borderColor = 'rgba(158, 211, 131, 0.5)';
                }
              }}
            >
              <Video className="w-6 h-6" />
              <span className="font-semibold">Camera</span>
            </Button>
            {isScreenShareSupported && (
            <Button
              variant={sourceType === 'screen' ? 'default' : 'outline'}
              onClick={() => setSourceType('screen')}
              disabled={isStreaming || isLoading}
              className={`flex items-center gap-2 transition-all duration-200 ${
                sourceType === 'screen' 
                  ? 'shadow-lg scale-105' 
                  : 'hover:scale-105'
              }`}
              style={sourceType === 'screen' ? { 
                backgroundColor: '#9ed383',
                color: 'white'
              } : {
                borderColor: 'rgba(158, 211, 131, 0.5)'
              }}
              onMouseEnter={(e) => {
                if (sourceType !== 'screen') {
                  e.currentTarget.style.borderColor = '#9ed383';
                }
              }}
              onMouseLeave={(e) => {
                if (sourceType !== 'screen') {
                  e.currentTarget.style.borderColor = 'rgba(158, 211, 131, 0.5)';
                }
              }}
            >
              <Monitor className="w-6 h-6" />
              <span className="font-semibold">Screen</span>
            </Button>
            )}
          </div>
        </div>

        {/* Device Selection (for camera mode) - hidden while streaming */}
        {sourceType === 'camera' && !isStreaming && (
          <div className="space-y-4 p-4 rounded-xl border" style={{ 
            backgroundColor: 'rgba(158, 211, 131, 0.05)',
            borderColor: 'rgba(158, 211, 131, 0.3)'
          }}>
            {/* Loading State */}
            {isRequestingPermission && !permissionGranted && (
              <div className="flex items-center justify-center gap-3 py-8">
                <Loader2 className="w-6 h-6 animate-spin" style={{ color: '#9ed383' }} />
                <p className="text-sm font-medium" style={{ color: '#9ed383' }}>
                  Requesting camera and microphone access...
                </p>
              </div>
            )}

            {/* Error State */}
            {permissionError && !permissionGranted && !isRequestingPermission && (
              <div className="flex items-start gap-3 p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
                <AlertCircle className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" />
                <div className="space-y-2 flex-1">
                  <p className="text-sm font-semibold text-red-500">Permission Required</p>
                  <p className="text-xs text-red-500">{permissionError}</p>
                  <Button 
                    onClick={requestDeviceAccess}
                    variant="outline"
                    size="sm"
                    className="mt-2 border-red-500/50 text-red-500 hover:bg-red-500/10"
                  >
                    Retry
                  </Button>
                </div>
              </div>
            )}

            {/* Device Selection - Only show when permission granted */}
            {permissionGranted && (
              <>
                <div className="space-y-3">
                  <Label className="text-sm font-semibold flex items-center gap-2">
                    <Camera className="w-4 h-4" style={{ color: '#9ed383' }} />
                    Camera Device
                  </Label>
                  <div className="relative">
                    <select
                      className="w-full p-3 pl-10 border-2 rounded-lg bg-background transition-all cursor-pointer font-medium"
                      value={selectedVideoDevice}
                      onChange={(e) => setSelectedVideoDevice(e.target.value)}
                      disabled={isStreaming}
                      style={{ borderColor: 'rgba(158, 211, 131, 0.5)' }}
                      onFocus={(e) => {
                        e.currentTarget.style.borderColor = '#9ed383';
                        e.currentTarget.style.boxShadow = '0 0 0 3px rgba(158, 211, 131, 0.2)';
                      }}
                      onBlur={(e) => {
                        e.currentTarget.style.borderColor = 'rgba(158, 211, 131, 0.5)';
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                    >
                      {videoDevices.map(device => (
                        <option key={device.deviceId} value={device.deviceId}>
                          {device.label || `Camera ${videoDevices.indexOf(device) + 1}`}
                        </option>
                      ))}
                    </select>
                    <Camera className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                  </div>
                </div>
                
                <div className="space-y-3">
                  <Label className="text-sm font-semibold flex items-center gap-2">
                    <Mic className="w-4 h-4" style={{ color: '#9ed383' }} />
                    Microphone
                  </Label>
                  <div className="relative">
                    <select
                      className="w-full p-3 pl-10 border-2 rounded-lg bg-background transition-all cursor-pointer font-medium"
                      value={selectedAudioDevice}
                      onChange={(e) => setSelectedAudioDevice(e.target.value)}
                      disabled={isStreaming}
                      style={{ borderColor: 'rgba(158, 211, 131, 0.5)' }}
                      onFocus={(e) => {
                        e.currentTarget.style.borderColor = '#9ed383';
                        e.currentTarget.style.boxShadow = '0 0 0 3px rgba(158, 211, 131, 0.2)';
                      }}
                      onBlur={(e) => {
                        e.currentTarget.style.borderColor = 'rgba(158, 211, 131, 0.5)';
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                    >
                      {audioDevices.map(device => (
                        <option key={device.deviceId} value={device.deviceId}>
                          {device.label || `Microphone ${audioDevices.indexOf(device) + 1}`}
                        </option>
                      ))}
                    </select>
                    <Mic className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* Screen Mode Info */}
        {sourceType === 'screen' && !isStreaming && (
          <div className="flex items-start gap-3 p-4 rounded-lg border" style={{
            backgroundColor: 'rgba(158, 211, 131, 0.1)',
            borderColor: 'rgba(158, 211, 131, 0.3)'
          }}>
            <Monitor className="w-5 h-5 mt-0.5 flex-shrink-0" style={{ color: '#9ed383' }} />
            <div className="space-y-1">
              <p className="text-sm font-semibold" style={{ color: '#9ed383' }}>Screen Share Mode</p>
              <p className="text-xs text-muted-foreground">You'll be prompted to select which screen or window to share when you start broadcasting.</p>
            </div>
          </div>
        )}

        {/* Error Display */}
        {error && (
          <div className="flex items-start gap-3 p-4 bg-red-500/10 border-2 border-red-500/30 rounded-lg animate-in slide-in-from-top-2">
            <AlertCircle className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" />
            <div className="space-y-1 flex-1">
              <p className="text-sm text-red-500">{error}</p>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-3 pt-2">
          {!isStreaming ? (
            <Button
              onClick={handleStartBroadcast}
              disabled={isLoading || isRequestingPermission || (sourceType === 'camera' && !permissionGranted)}
              className="flex-1 h-14 shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-105 text-base font-bold text-white"
              size="lg"
              style={{ backgroundColor: '#9ed383' }}
              onMouseEnter={(e) => {
                if (!isLoading && !isRequestingPermission && !(sourceType === 'camera' && !permissionGranted)) {
                  e.currentTarget.style.backgroundColor = '#8bc973';
                }
              }}
              onMouseLeave={(e) => {
                if (!isLoading && !isRequestingPermission && !(sourceType === 'camera' && !permissionGranted)) {
                  e.currentTarget.style.backgroundColor = '#9ed383';
                }
              }}
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Starting Stream...
                </>
              ) : (
                <>
                  <Radio className="w-5 h-5 mr-2" />
                  Start Streaming
                </>
              )}
            </Button>
          ) : (
            <div className="flex flex-col gap-3 w-full">
              {/* Embedded Stream Viewer */}
              {streamPlaybackId && (
                <div className="space-y-3">
                  <div className="relative bg-black rounded-lg overflow-hidden" style={{ aspectRatio: '16/9' }}>
                    <StreamComponent 
                      controls 
                      src={streamPlaybackId} 
                      className="w-full h-full" 
                      autoplay 
                      muted={isMuted}
                      preload="metadata"
                    /> 
                  </div>
                  
                  {/* Volume Control */}
                  <div className="flex items-center gap-3 p-3 rounded-lg border" style={{ 
                    backgroundColor: 'rgba(158, 211, 131, 0.05)',
                    borderColor: 'rgba(158, 211, 131, 0.3)'
                  }}>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={toggleMute}
                      className="h-9 w-9 shrink-0"
                      style={{ borderColor: 'rgba(158, 211, 131, 0.5)' }}
                    >
                      {isMuted || volume === 0 ? (
                        <VolumeX className="w-4 h-4" />
                      ) : (
                        <Volume2 className="w-4 h-4" />
                      )}
                    </Button>
                    <div className="flex-1 min-w-[100px]">
                      <Slider
                        value={[volume]}
                        onValueChange={handleVolumeChange}
                        max={100}
                        step={1}
                        className="w-full"
                      />
                    </div>
                    <span className="text-sm text-muted-foreground w-10 text-right">
                      {volume}%
                    </span>
                  </div>
                </div>
              )}
              
              <Button
                onClick={handleStopBroadcast}
                className="w-full h-14 shadow-lg hover:shadow-xl transition-all duration-200 text-base font-bold text-white"
                size="lg"
                style={{ backgroundColor: '#9ed383' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#8bc973';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = '#9ed383';
                }}
              >
                <Square className="w-5 h-5 mr-2 fill-current" />
                Stop Streaming
              </Button>
            </div>
          )}
        </div>
        
        {/* Help Text */}
        {!isStreaming && (
          <p className="text-xs text-center text-muted-foreground">
            Make sure you have a stable internet connection before going live
          </p>
        )}
      </CardContent>
    </Card>
  );
});

BroadcastPanel.displayName = 'BroadcastPanel';

export default BroadcastPanel;