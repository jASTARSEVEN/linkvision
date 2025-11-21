import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Settings } from "lucide-react";
import { useState, useEffect } from "react";

// import PlaySection from "./PlaySection";
// import DashPlay from "./DashPlay";
// import HlsPlay from "./HlsPlay";

interface StreamCardProps {
  id: string;
  title: string;
  status: boolean;
  thumbnailUrl?: string;
  hasAudio?: boolean;
  onPlay?: () => void;
  onConfigure?: () => void;
  showControls?: boolean;
  tenantName?: string;
  inputUid?: string;
  }

export default function StreamCard({
  id,
  title,
  thumbnailUrl,
  onConfigure,
  tenantName, 
  inputUid,
}: StreamCardProps) {
  const [shouldRenderStream, setShouldRenderStream] = useState(false);
  
  // Delay rendering the Stream component to ensure stream is ready
  useEffect(() => {
    if (thumbnailUrl?.includes("webRTC") && inputUid) {
      // Small delay to ensure stream is ready before rendering
      const timer = setTimeout(() => {
        setShouldRenderStream(true);
      }, 500);
      return () => clearTimeout(timer);
    } else {
      setShouldRenderStream(false);
    }
  }, [thumbnailUrl, inputUid]);

  // console.log("tenantName", thumbnailUrl);
  console.log("@inputUid-inputUid", inputUid);
  
  // Use iframe embed URL for Cloudflare Stream to avoid 405 errors
  const getStreamEmbedUrl = (uid: string) => {
    let baseUrl = '';
    // Extract domain from thumbnailUrl if available, otherwise use default
    if (thumbnailUrl) {
      try {
        const url = new URL(thumbnailUrl);
        const domain = url.hostname;
        // Extract customer ID from domain (e.g., customer-xyd010j0907teykv.cloudflarestream.com)
        if (domain.includes('cloudflarestream.com')) {
          baseUrl = `https://${domain.split('/')[0]}/${uid}/iframe`;
        }
      } catch (e) {
        // Fall through to default
      }
    }
    // Fallback to default domain (should be configured via env in production)
    if (!baseUrl) {
      baseUrl = `https://customer-xyd010j0907teykv.cloudflarestream.com/${uid}/iframe`;
    }
    // Add autoplay parameter
    return `${baseUrl}?autoplay=true`;
  };

  return (
    <Card className="overflow-hidden group" data-testid={`card-stream-${id}`}>
      <div className="relative aspect-video bg-black">
        {
          thumbnailUrl?.includes("webRTC") && inputUid ? (
            shouldRenderStream ? (
              <iframe
                key={inputUid}
                src={getStreamEmbedUrl(inputUid)}
                style={{ border: 'none', position: 'absolute', top: 0, left: 0, height: '100%', width: '100%' }}
                allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;"
                allowFullScreen={true}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-white">
                Loading stream...
              </div>
            )
          ) : thumbnailUrl ? (
            <iframe
              src={thumbnailUrl}
              style={{ border: 'none', position: 'absolute', top: 0, left: 0, height: '100%', width: '100%' }}
              allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;"
              allowFullScreen={true}
            ></iframe> 
          ) : (
            <div className="w-full h-full flex items-center justify-center text-white">
              No stream available
            </div>
          )
        }
        
         
        
        {/* <div className="absolute top-2 left-2 flex justify-between w-[96%]">
          <StreamStatusBadge status={status ? "live" : "offline"} /> 
        </div> */}

        {/* {showControls && (
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-3 opacity-0 group-hover:opacity-100 transition-opacity">
            <div className="flex items-center gap-2">
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8 text-white hover:bg-white/20"
                onClick={handlePlayToggle}
                data-testid={`button-play-${id}`}
              >
                <Play className="w-4 h-4" />
              </Button>
              
              {hasAudio && (
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 text-white hover:bg-white/20"
                  onClick={() => {
                    setIsMuted(!isMuted);
                    console.log(`Stream ${id} mute toggled`);
                  }}
                  data-testid={`button-mute-${id}`}
                >
                  {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </Button>
              )}

              <div className="flex-1" />
              
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8 text-white hover:bg-white/20"
                onClick={() => console.log(`Stream ${id} fullscreen`)}
                data-testid={`button-fullscreen-${id}`}
              >
                <Maximize2 className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )} */}
      </div>

      <div className="p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <h3 className="font-medium text-sm truncate" data-testid={`text-stream-title-${id}`}>
              {title}
            </h3> 
            {tenantName && (
              <p className="text-xs text-muted-foreground mt-0.5" data-testid={`text-tenant-name-${id}`}>
                Tenant Name: {tenantName}
              </p>
            )}
          </div>
          
          {onConfigure && (
            <Button
              size="icon"
              variant="ghost"
              className="h-8 w-8 flex-shrink-0"
              onClick={onConfigure}
              data-testid={`button-configure-${id}`}
            >
              <Settings className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}
