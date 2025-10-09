import { Button } from "@/components/ui/button";
import { LayoutGrid, Grid3x3, Square, Maximize2 } from "lucide-react";
import { useState } from "react";
import StreamCard from "./StreamCard";

type LayoutType = "single" | "quad" | "nine";

interface Stream {
  id: string;
  title: string;
  status: "live" | "offline" | "error" | "buffering";
  hasAudio: boolean;
}

interface MultiStreamViewerProps {
  streams?: Stream[];
  initialLayout?: LayoutType;
}

export default function MultiStreamViewer({ 
  streams = [],
  initialLayout = "quad"
}: MultiStreamViewerProps) {
  const [layout, setLayout] = useState<LayoutType>(initialLayout);
  // const [selectedStreams, setSelectedStreams] = useState<string[]>([]);

  // todo: remove mock functionality
  const mockStreams: Stream[] = streams.length > 0 ? streams : [
    { id: "stream-001", title: "Main Event Camera", status: "live", hasAudio: true },
    { id: "stream-002", title: "Backup Feed", status: "live", hasAudio: false },
    { id: "stream-003", title: "Audience View", status: "buffering", hasAudio: true },
    { id: "stream-004", title: "Stage Left", status: "offline", hasAudio: false },
    { id: "stream-005", title: "Stage Right", status: "live", hasAudio: true },
    { id: "stream-006", title: "Overhead", status: "live", hasAudio: false },
    { id: "stream-007", title: "Wide Shot", status: "live", hasAudio: true },
    { id: "stream-008", title: "Close Up", status: "offline", hasAudio: false },
    { id: "stream-009", title: "Detail Camera", status: "live", hasAudio: false },
  ];

  const maxStreams = layout === "single" ? 1 : layout === "quad" ? 4 : 9;
  const displayStreams = mockStreams.slice(0, maxStreams);

  const gridClasses = {
    single: "grid-cols-1",
    quad: "grid-cols-2 gap-2",
    nine: "grid-cols-3 gap-1",
  };

  return (
    <div className="h-screen flex flex-col bg-black">
      <div className="bg-background border-b p-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="font-semibold text-sm">Multi-Stream Viewer</h2>
          <span className="text-xs text-muted-foreground">
            {displayStreams.filter(s => s.status === "live").length} of {displayStreams.length} live
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-muted p-1 rounded-lg">
            <Button
              size="icon"
              variant={layout === "single" ? "default" : "ghost"}
              className="h-7 w-7"
              onClick={() => {
                setLayout("single");
                console.log("Layout changed to single");
              }}
              data-testid="button-layout-single"
            >
              <Square className="w-4 h-4" />
            </Button>
            <Button
              size="icon"
              variant={layout === "quad" ? "default" : "ghost"}
              className="h-7 w-7"
              onClick={() => {
                setLayout("quad");
                console.log("Layout changed to quad");
              }}
              data-testid="button-layout-quad"
            >
              <LayoutGrid className="w-4 h-4" />
            </Button>
            <Button
              size="icon"
              variant={layout === "nine" ? "default" : "ghost"}
              className="h-7 w-7"
              onClick={() => {
                setLayout("nine");
                console.log("Layout changed to nine");
              }}
              data-testid="button-layout-nine"
            >
              <Grid3x3 className="w-4 h-4" />
            </Button>
          </div>

          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8"
            onClick={() => {
              console.log("Fullscreen toggled");
              document.documentElement.requestFullscreen?.();
            }}
            data-testid="button-fullscreen-viewer"
          >
            <Maximize2 className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className={`flex-1 p-2 grid ${gridClasses[layout]} overflow-auto`}>
        {displayStreams.map((stream) => (
          <div key={stream.id} className="min-h-0">
            <StreamCard
              id={stream.id}
              title={stream.title}
              status={stream.status}
              hasAudio={stream.hasAudio}
              showControls={true}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
