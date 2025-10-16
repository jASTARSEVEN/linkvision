import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Play, Volume2, VolumeX, Maximize2, Settings } from "lucide-react";
import StreamStatusBadge from "./StreamStatusBadge";
import { useState } from "react";
import { Badge } from "@/components/ui/badge"; 
import PlaySection from "./PlaySection"; 
type StreamStatus = "live" | "offline" | "error" | "buffering";
 
interface StreamCardProps {
  id: string;
  title: string;
  status: StreamStatus;
  thumbnailUrl?: string;
  hasAudio?: boolean;
  onPlay?: () => void;
  onConfigure?: () => void;
  showControls?: boolean;
  tenantName?: string; 
}

export default function StreamCard({
  id,
  title,
  status,
  thumbnailUrl,
  hasAudio = true,
  onPlay,
  onConfigure,
  showControls = true,
  tenantName,
}: StreamCardProps) {
  const [isMuted, setIsMuted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(status === "live");

  const handlePlayToggle = () => {
    setIsPlaying(!isPlaying);
    onPlay?.();
    console.log(`Stream ${id} play toggled`);
  };

  console.log("tenantName", thumbnailUrl);
  return (
    <Card className="overflow-hidden group" data-testid={`card-stream-${id}`}>
      <div className="relative aspect-video bg-black">
        {thumbnailUrl ? (
          <PlaySection thumbnailUrl={thumbnailUrl} /> 
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-muted to-accent">
            <Play className="w-12 h-12 text-muted-foreground" />
          </div>
        )}
        
        {/* <div className="absolute top-2 left-2 flex justify-between w-[96%]">
          <StreamStatusBadge status={status} /> 
        </div>  */}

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
