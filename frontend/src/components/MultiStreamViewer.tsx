import { Button } from "@/components/ui/button";
import { LayoutGrid, Grid3x3, Square, Maximize2, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { useState, useEffect } from "react";
import StreamCard from "./StreamCard";
import { api } from "@/lib/api";

type LayoutType = "single" | "quad" | "nine";

interface Stream {
  id: number;
  name: string;
  status: number; // 0=offline, 1=starting, 2=live, 3=stopping, 4=error
  input_uid?: string;
  input_protocol?: string;
  input_url_rtmp?: string;
  input_url_srt?: string;
  input_url_webRTC?: string;
  tenant_id?: number;
  tenant_name?: string;
  created_at: string;
  updated_at?: string;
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
  const [allStreams, setAllStreams] = useState<Stream[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const streamsPerPage = layout === "single" ? 1 : layout === "quad" ? 4 : 9;

  // Fetch streams data
  useEffect(() => {
    const fetchStreams = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // If streams are provided as props, use them
        if (streams.length > 0) {
          setAllStreams(streams);
          setTotalPages(Math.ceil(streams.length / streamsPerPage));
        } else {
          // Fetch from API
          const fetchedStreams = await api.getMyStreams();
          if(fetchedStreams.length > 0) {
            setAllStreams(fetchedStreams);
            setTotalPages(Math.ceil(fetchedStreams.length / streamsPerPage));
          }
          console.log("@fetchedStreams#", fetchedStreams);
        }
      } catch (err) {
        console.error('Failed to fetch streams:', err);
        setError(err instanceof Error ? err.message : 'Failed to load streams');
        setAllStreams([]);
      } finally {
        setLoading(false);
      }
    };

    fetchStreams();
  }, [streamsPerPage]);

  // Calculate current page streams
  const startIndex = (currentPage - 1) * streamsPerPage;
  const endIndex = startIndex + streamsPerPage;
  const displayStreams = allStreams.slice(startIndex, endIndex);

  // Reset to first page when layout changes
  useEffect(() => {
    setCurrentPage(1);
    setTotalPages(Math.ceil(allStreams.length / streamsPerPage));
  }, [layout, allStreams.length, streamsPerPage]);

  // Helper function to convert status number to readable status
  const getStatusText = (status: number): string => {
    switch (status) {
      case 0: return "offline";
      case 1: return "starting";
      case 2: return "live";
      case 3: return "stopping";
      case 4: return "error";
      default: return "unknown";
    }
  };

  // Pagination handlers
  const goToNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const goToPrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const goToPage = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  const gridClasses = {
    single: "grid-cols-1 gap-4",
    quad: "grid-cols-1 sm:grid-cols-2 gap-4",
    nine: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4",
  };

  return (
    <div className="h-screen flex flex-col bg-gradient-to-br from-blue-900 via-purple-800 to-indigo-900">
      {/* Enhanced Header */}
      <div className="bg-gradient-to-r from-blue-800/90 to-purple-800/90 backdrop-blur-sm border-b border-blue-600/50 shadow-lg">
        <div className="px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
              <h2 className="font-bold text-lg text-white">Multi-Stream Viewer</h2>
            </div>
            <div className="hidden sm:flex items-center gap-2 px-3 py-1 bg-blue-600/50 rounded-full">
              <span className="text-sm text-blue-100">
                {loading ? (
                  <div className="flex items-center gap-2">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    Loading...
                  </div>
                ) : (
                  `${displayStreams.filter(s => s.status === 2).length} of ${displayStreams.length} live`
                )}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Layout Controls */}
            <div className="flex items-center gap-1 bg-blue-600/50 p-1 rounded-xl border border-blue-500/50">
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

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex items-center gap-2 bg-purple-600/50 p-1 rounded-xl border border-purple-500/50">
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 transition-all duration-200 hover:scale-105"
                  onClick={goToPrevPage}
                  disabled={currentPage === 1}
                  data-testid="button-prev-page"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                
                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (currentPage <= 3) {
                      pageNum = i + 1;
                    } else if (currentPage >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = currentPage - 2 + i;
                    }
                    
                    return (
                      <Button
                        key={pageNum}
                        size="sm"
                        variant={currentPage === pageNum ? "default" : "ghost"}
                        className="h-8 w-8 text-xs transition-all duration-200 hover:scale-105"
                        onClick={() => goToPage(pageNum)}
                        data-testid={`button-page-${pageNum}`}
                      >
                        {pageNum}
                      </Button>
                    );
                  })}
                </div>

                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 transition-all duration-200 hover:scale-105"
                  onClick={goToNextPage}
                  disabled={currentPage === totalPages}
                  data-testid="button-next-page"
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            )}

            {/* Fullscreen Button */}
            <Button
              size="icon"
              variant="ghost"
              className="h-9 w-9 text-blue-200 hover:text-white hover:bg-blue-600/50 transition-all duration-200 hover:scale-105"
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
      <div className={`flex-1 p-6 ${loading || error ? 'flex items-center justify-center' : `grid ${gridClasses[layout]} overflow-auto transition-all duration-300 ease-in-out`}`}>
        {loading ? (
          <div className="flex flex-col items-center gap-4 text-blue-200">
            <Loader2 className="w-12 h-12 animate-spin text-blue-400" />
            <p className="text-lg">Loading streams...</p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center gap-4 text-red-300">
            <div className="w-12 h-12 bg-red-500/30 rounded-full flex items-center justify-center">
              <span className="text-2xl">⚠️</span>
            </div>
            <p className="text-lg">Failed to load streams</p>
            <p className="text-sm text-red-200">{error}</p>
            <Button 
              onClick={() => window.location.reload()} 
              variant="outline"
              className="mt-2 border-red-400 text-red-300 hover:bg-red-500/20"
            >
              Retry
            </Button>
          </div>
        ) : displayStreams.length === 0 ? (
          <div className="flex flex-col items-center gap-4 text-blue-200">
            <div className="w-12 h-12 bg-blue-500/30 rounded-full flex items-center justify-center">
              <span className="text-2xl">📺</span>
            </div>
            <p className="text-lg">No streams available</p>
            <p className="text-sm text-blue-300">Check back later for live content</p>
          </div>
        ) : (
          displayStreams.map((stream, index) => (
            <div 
              key={stream.id} 
              className="transform transition-all duration-300 ease-in-out hover:scale-[1.02] hover:z-10"

            >
              <div className="bg-gradient-to-br from-blue-800/40 to-purple-800/40 backdrop-blur-sm rounded-xl border border-blue-500/50 shadow-lg hover:shadow-xl hover:shadow-blue-900/50 transition-all duration-300 overflow-hidden">
                <StreamCard
                  id={stream.id.toString()}
                  title={stream.name}
                  status={getStatusText(stream.status) as "live" | "offline" | "error" | "buffering"}
                  tenantName={stream.tenant_name}
                  thumbnailUrl={stream.input_url_webRTC || stream.input_url_rtmp || stream.input_url_srt}
                  showControls={true}
                />
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
