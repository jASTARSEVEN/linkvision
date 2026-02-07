import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Play, Video, Loader2, LayoutGrid, Square, Grid3X3, ChevronLeft, ChevronRight } from "lucide-react";
import { useState, useEffect, useCallback } from "react";
import StreamCard from "./StreamCard";
import { api, type UserResponse } from "@/lib/api";
import { useWebSocket } from "@/hooks/useWebSocket";

interface OutputStream {
  id: number;
  status: boolean;
  protocol: string;
  stream_name: string; 
  input_uid: string;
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
  const [layoutMode, setLayoutMode] = useState<'single' | 'quad' | 'nine'>('single');
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(9); // Default for nine view
  const [user, setUser] = useState<UserResponse | null>(null);
  
  useEffect(() => {
    const getUser = async () => {
      const user: UserResponse = await api.getCurrentUser();
      setUser(user);
      
      // Load saved mode and set layout accordingly
      if (user.mode !== null && user.mode !== undefined) {
        let layoutMode: 'single' | 'quad' | 'nine' = 'single';
        let itemsPerPage = 1;
        
        switch (user.mode) {
          case 1:
            layoutMode = 'single';
            itemsPerPage = 1;
            break;
          case 2:
            layoutMode = 'quad';
            itemsPerPage = 4;
            break;
          case 3:
            layoutMode = 'nine';
            itemsPerPage = 9;
            break;
        }
        
        setLayoutMode(layoutMode);
        setItemsPerPage(itemsPerPage);
      }
    }
    getUser();
  }, []);
  
  // Fetch streams data function
  const fetchStreams = useCallback(async () => {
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
  }, []);

  // Fetch streams on mount
  useEffect(() => {
    fetchStreams();
  }, [fetchStreams]);
  
  useEffect(() => {
    api.getStreamsStatus().then((data) => {
      console.log("@data-data", data);
    });
  }, []);

  // WebSocket connection for real-time stream updates
  // Only connect after user is loaded (user !== null) and has an ID
  useWebSocket({
    userId: user?.id ?? null,
    enabled: user !== null && typeof user?.id === 'number',
    handlers: {
      onStreamStatusChanged: async (event: any) => {
        console.log("@event-event", event);
        // Refresh streams list
        try {
          if(event.status === true) {
            fetchStreams();
          } else {
            const streamsData = await api.getMyStreams();
            setStreams(streamsData);
          } 
        } catch (err) {
          console.error("Failed to refresh streams:", err);
        }
      },
      onStreamStopped: async (event: any) => {
        console.log("🛑 Stream stopped:", event);
        // Refresh the streams list when a stream is deleted
        try {
          await fetchStreams();
        } catch (err) {
          console.error("Failed to refresh streams after stop:", err);
        }
      },
    },
  });
  

  console.log("@streams-streams", streams);
  // Reset pagination when search query changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]); 

  const filteredStreams = streams.filter(stream =>
    stream.stream_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Handle layout mode change
  const handleLayoutModeChange = async (mode: 'single' | 'quad' | 'nine') => {
    setLayoutMode(mode);
    setCurrentPage(1); // Reset to first page when changing layout
    
    // Update items per page based on layout mode
    let modeValue: number;
    switch (mode) {
      case 'single':
        setItemsPerPage(1);
        modeValue = 1;
        break;
      case 'quad':
        setItemsPerPage(4);
        modeValue = 2;
        break;
      case 'nine':
        setItemsPerPage(9);
        modeValue = 3;
        break;
    }
    
    // Save mode to user model
    if (user) {
      try {
        const updateData: Partial<UserResponse> = { mode: modeValue };
        await api.updateCurrentUser(updateData);
        // Update local user state
        setUser({ ...user, mode: modeValue } as UserResponse);
      } catch (err) {
        console.error("Failed to save layout mode:", err);
      }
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
                      inputUid={stream.input_uid || ""}
                      thumbnailUrl={stream.protocol === "HLS" ? stream.hls_playback_url : (stream.protocol === "DASH" ? stream.dash_playback_url : stream.webrtc_playback_url)}
                      tenantName={stream.tenant_name}
                      status={stream.status}
                      protocol={stream.protocol}
                    /> 
                  </div>
                ))}
              </div> 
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
