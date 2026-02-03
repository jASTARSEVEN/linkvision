import { useState, useEffect, forwardRef, useImperativeHandle } from 'react';
import { useWHIPClient } from '@/hooks/useWHIPClient';
import type { BroadcastConfig } from '@/hooks/useWHIPClient';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Video, 
  Monitor, 
  Radio,
  Square,
  Mic,
  Camera,
  AlertCircle,
  Loader2,
} from 'lucide-react';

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

  // Expose stop method and streaming state via ref
  useImperativeHandle(ref, () => ({
    stopStreaming: async () => {
      await handleStopBroadcast();
    },
    isStreaming
  }));

  // Get available devices
  useEffect(() => {
    const getDevices = async () => {
      try {
        // Need to request permission first
        await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        const deviceList = await navigator.mediaDevices.enumerateDevices();
        setDevices(deviceList);
        
        const videoDevices = deviceList.filter(d => d.kind === 'videoinput');
        const audioDevices = deviceList.filter(d => d.kind === 'audioinput');
        
        if (videoDevices.length) setSelectedVideoDevice(videoDevices[0].deviceId);
        if (audioDevices.length) setSelectedAudioDevice(audioDevices[0].deviceId);
      } catch (err) {
        console.error('Failed to get devices:', err);
      }
    };
    getDevices();
  }, []); 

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

    try { 
      setIsLoading(true);
      await start(whipUrl, config);
      // Open new tab with encoded WHIP URL and streamId
      const encodedWhipUrl = btoa(extractStreamId(whipUrl) || "");
      const viewerUrl = streamId 
        ? `/video/streams/${streamId}/${encodedWhipUrl}`
        : `/video/streams/${encodedWhipUrl}`;
      window.open(viewerUrl, '_blank');
      onStreamStart?.();
    } catch (err) {
      console.error('Failed to start broadcast:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStopBroadcast = async () => {
    await stop();
    onStreamEnd?.();
  };
  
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
          <div className="grid grid-cols-2 gap-3">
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
          </div>
        </div>

        {/* Device Selection (for camera mode) */}
        {sourceType === 'camera' && (
          <div className="space-y-4 p-4 rounded-xl border" style={{ 
            backgroundColor: 'rgba(158, 211, 131, 0.05)',
            borderColor: 'rgba(158, 211, 131, 0.3)'
          }}>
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
                  disabled={isStreaming || isLoading}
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
                  disabled={isStreaming || isLoading}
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
              disabled={isLoading}
              className="flex-1 h-14 shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-105 text-base font-bold text-white"
              size="lg"
              style={{ backgroundColor: '#9ed383' }}
              onMouseEnter={(e) => {
                if (!isLoading) {
                  e.currentTarget.style.backgroundColor = '#8bc973';
                }
              }}
              onMouseLeave={(e) => {
                if (!isLoading) {
                  e.currentTarget.style.backgroundColor = '#9ed383';
                }
              }}
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Starting...
                </>
              ) : (
                <>
                  <Radio className="w-5 h-5 mr-2" />
                  Start Streaming
                </>
              )}
            </Button>
          ) : (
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