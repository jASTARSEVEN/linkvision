import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Play, Video, Loader2, LayoutGrid, Square, Grid3X3, ChevronLeft, ChevronRight } from "lucide-react";
import { useState, useEffect } from "react";
import StreamCard from "./StreamCard";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

interface OutputStream {
  id: number;
  status: boolean;
  protocol: string;
  stream_name: string; 
  webrtc_playback_url: string;
  hls_playback_url: string;
  dash_playback_url: string;
  tenant_id?: number;
  tenant_name?: string;
}

export default function UserDashboard() { 

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStreams] = useState<number[]>([]);
  const [streams, setStreams] = useState<OutputStream[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();
  const [recentStream, setRecentStream] = useState<OutputStream | null>(null);
  // Layout mode state
  const [layoutMode, setLayoutMode] = useState<'single' | 'quad' | 'nine'>('single');
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(9); // Default for nine view

  // Fetch streams data
  useEffect(() => {
    const fetchStreams = async () => {
      try {
        setLoading(true);
        setError(null);
        const streamsData = await api.getMyStreams();
        setStreams(streamsData);
      } catch (err) {
        console.error("Failed to fetch streams:", err);
        setError(err instanceof Error ? err.message : "Failed to fetch streams");
      } finally {
        setLoading(false);
      }
    };

    fetchStreams();
  }, []);

  // WebSocket connection for real-time status updates
  useEffect(() => {
    // Derive WebSocket URL from API base URL or use env variable
    const getWebSocketUrl = () => {
      if (import.meta.env.VITE_WS_URL) {
        return import.meta.env.VITE_WS_URL;
      }
      const apiUrl = import.meta.env.VITE_API_URL || `https://${window.location.host}/api/v1`;
      // Convert http:// to ws:// and remove /api/v1
      const wsUrl = apiUrl.replace('https://', 'wss://').replace('/api/v1', '');
      return `${wsUrl}/ws/streams`;
    }; 
    const ws = new WebSocket(getWebSocketUrl());

    ws.onopen = () => {
      console.log("🟢 Connected to stream status updates");
    };

    ws.onmessage = async (msg) => {
      try {
        const data = JSON.parse(msg.data);
        console.log("📨 WebSocket message received:", data);
        
        if (data.event === "stream_status_changed") {
          console.log("🔄 Stream status changed:", data);
          // Refresh streams list
          try {
            const streamsData = await api.getMyStreams();
            setStreams(streamsData);
            const changedId = data.stream_id;
            if (changedId) {
              const s = streamsData.find(x => x.id === Number(changedId)) ?? null;
              setRecentStream(s || null);
            }
            console.log("✅ Streams refreshed after status change");
            toast({
              title: "Success",
              description: "Live stream status updated",
            });
          } catch (err) {
            console.error("Failed to refresh streams:", err);
          }
        }
      } catch (err) {
        console.error("Error parsing WebSocket message:", err);
      }
    };

    ws.onerror = (error) => {
      console.error("❌ WebSocket error:", error);
    };

    ws.onclose = () => {
      console.log("🔴 WebSocket disconnected");
    };

    // Cleanup on unmount
    return () => {
      ws.close();
    };
  }, []);

 
  // Reset pagination when search query changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);
  console.log("@streams#", streams);
  const filteredStreams = streams.filter(stream =>
    stream.stream_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Handle layout mode change
  const handleLayoutModeChange = (mode: 'single' | 'quad' | 'nine') => {
    setLayoutMode(mode);
    setCurrentPage(1); // Reset to first page when changing layout
    
    // Update items per page based on layout mode
    switch (mode) {
      case 'single':
        setItemsPerPage(1);
        break;
      case 'quad':
        setItemsPerPage(4);
        break;
      case 'nine':
        setItemsPerPage(9);
        break;
    }
  };

  // Pagination calculations
  const totalPages = Math.ceil(filteredStreams.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedStreams = filteredStreams.slice(startIndex, endIndex);

  const handleWatchSelected = () => {
    console.log("Watch selected streams:", selectedStreams);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Available Streams</h2>
          <p className="text-muted-foreground mt-1">Select streams to watch</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-muted rounded-lg p-1">
            <Button
              onClick={() => handleLayoutModeChange('single')}
              variant={layoutMode === 'single' ? 'default' : 'ghost'}
              size="sm"
              className="h-8 w-8 p-0"
              data-testid="button-single-view"
            >
              <Square className="w-4 h-4" />
            </Button>
            <Button
              onClick={() => handleLayoutModeChange('quad')}
              variant={layoutMode === 'quad' ? 'default' : 'ghost'}
              size="sm"
              className="h-8 w-8 p-0"
              data-testid="button-quad-view"
            >
              <LayoutGrid className="w-4 h-4" />
            </Button>
            <Button
              onClick={() => handleLayoutModeChange('nine')}
              variant={layoutMode === 'nine' ? 'default' : 'ghost'}
              size="sm"
              className="h-8 w-8 p-0"
              data-testid="button-nine-view"
            >
              <Grid3X3 className="w-4 h-4" />
            </Button>
          </div>
          {selectedStreams.length > 0 && (
            <Button onClick={handleWatchSelected} data-testid="button-watch-selected">
              <Play className="w-4 h-4 mr-2" />
              Watch {selectedStreams.length} Stream{selectedStreams.length !== 1 ? 's' : ''}
            </Button>
          )}
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search streams..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
              data-testid="input-search-streams"
            />
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-12">
              <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4" />
              <p className="text-sm text-muted-foreground">Loading streams...</p>
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-muted rounded-lg mx-auto flex items-center justify-center mb-4">
                <Video className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="font-semibold mb-2">Error loading streams</h3>
              <p className="text-sm text-muted-foreground mb-4">{error}</p>
              <Button 
                onClick={() => window.location.reload()} 
                variant="outline"
                size="sm"
              >
                Retry
              </Button>
            </div>
          ) : (
            <>
              <div className={`grid gap-4 ${
                layoutMode === 'single' ? 'grid-cols-1' :
                layoutMode === 'quad' ? 'grid-cols-1 md:grid-cols-2' :
                'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
              }`}>
                {paginatedStreams.map((stream) => (
                  <div key={stream.id} className="relative"> 
                    <StreamCard
                      id={stream.id.toString()}
                      title={stream.stream_name}
                      thumbnailUrl={stream.protocol === "HLS" ? stream.hls_playback_url : (stream.protocol === "DASH" ? stream.dash_playback_url : stream.webrtc_playback_url)}
                      tenantName={stream.tenant_name}
                      status={stream.status}
                    /> 
                  </div>
                ))}
              </div>
              
                {recentStream && (
                  <div className="mb-4">
                    <StreamCard
                      id={recentStream.id.toString()}
                      title={recentStream.stream_name}
                      thumbnailUrl={
                        recentStream.protocol === "HLS"
                          ? recentStream.hls_playback_url
                          : recentStream.protocol === "DASH"
                          ? recentStream.dash_playback_url
                          : recentStream.webrtc_playback_url
                      }
                      tenantName={recentStream.tenant_name}
                      status={recentStream.status}
                    />
                  </div>
                )}
              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-6">
                  <Button
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    variant="outline"
                    size="sm"
                    data-testid="button-prev-page"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Previous
                  </Button>
                  
                  <div className="flex items-center gap-1">
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                      <Button
                        key={page}
                        onClick={() => handlePageChange(page)}
                        variant={currentPage === page ? 'default' : 'outline'}
                        size="sm"
                        className="w-8 h-8 p-0"
                        data-testid={`button-page-${page}`}
                      >
                        {page}
                      </Button>
                    ))}
                  </div>
                  
                  <Button
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    variant="outline"
                    size="sm"
                    data-testid="button-next-page"
                  >
                    Next
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              )}
            </>
          )}

          {!loading && !error && filteredStreams.length === 0 && (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-muted rounded-lg mx-auto flex items-center justify-center mb-4">
                <Video className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="font-semibold mb-2">No streams found</h3>
              <p className="text-sm text-muted-foreground">
                {streams.length === 0 
                  ? "No streams available for your tenant" 
                  : "Try adjusting your search query"
                }
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
