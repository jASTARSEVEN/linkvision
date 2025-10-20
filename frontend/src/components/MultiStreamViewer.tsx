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
    single: "grid-cols-1 gap-4",
    quad: "grid-cols-1 sm:grid-cols-2 gap-4",
    nine: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4",
  };

  return (
    <div className="h-screen flex flex-col bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Enhanced Header */}
      <div className="bg-slate-800/90 backdrop-blur-sm border-b border-slate-700/50 shadow-lg">
        <div className="px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
              <h2 className="font-bold text-lg text-white">Multi-Stream Viewer</h2>
            </div>
            <div className="hidden sm:flex items-center gap-2 px-3 py-1 bg-slate-700/50 rounded-full">
              <span className="text-sm text-slate-300">
                {displayStreams.filter(s => s.status === "live").length} of {displayStreams.length} live
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Layout Controls */}
            <div className="flex items-center gap-1 bg-slate-700/50 p-1 rounded-xl border border-slate-600/50">
              <Button
                size="icon"
                variant={layout === "single" ? "default" : "ghost"}
                className="h-8 w-8 transition-all duration-200 hover:scale-105"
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
                className="h-8 w-8 transition-all duration-200 hover:scale-105"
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
                className="h-8 w-8 transition-all duration-200 hover:scale-105"
                onClick={() => {
                  setLayout("nine");
                  console.log("Layout changed to nine");
                }}
                data-testid="button-layout-nine"
              >
                <Grid3x3 className="w-4 h-4" />
              </Button>
            </div>

            {/* Fullscreen Button */}
            <Button
              size="icon"
              variant="ghost"
              className="h-9 w-9 text-slate-300 hover:text-white hover:bg-slate-700/50 transition-all duration-200 hover:scale-105"
              onClick={() => {
                console.log("Fullscreen toggled");
                document.documentElement.requestFullscreen?.();
              }}
              data-testid="button-fullscreen-viewer"
            >
              <Maximize2 className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </div>

      {/* Enhanced Stream Grid */}
      <div className={`flex-1 p-6 grid ${gridClasses[layout]} overflow-auto transition-all duration-300 ease-in-out`}>
        {displayStreams.map((stream, index) => (
          <div 
            key={stream.id} 
            className="min-h-0 transform transition-all duration-300 ease-in-out hover:scale-[1.02] hover:z-10"
            style={{ animationDelay: `${index * 100}ms` }}
          >
            <div className="h-full bg-slate-800/30 backdrop-blur-sm rounded-xl border border-slate-700/50 shadow-lg hover:shadow-xl hover:shadow-slate-900/50 transition-all duration-300 overflow-hidden">
              <StreamCard
                id={stream.id}
                title={stream.title}
                status={stream.status}
                hasAudio={stream.hasAudio}
                showControls={true}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
