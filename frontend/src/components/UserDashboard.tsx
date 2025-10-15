import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Play, Video, Loader2 } from "lucide-react";
import { useState, useEffect } from "react";
import StreamCard from "./StreamCard";
import { Checkbox } from "@/components/ui/checkbox";
import { AuthManager } from "@/lib/auth";
import { api } from "@/lib/api";

interface Stream {
  id: number;
  name: string;
  status: number; // 0=offline, 1=starting, 2=live, 3=stopping, 4=error
  input_url: string;
  output_url: string;
  input_uid?: string;
  tenant_id?: number;
  created_at: string;
  updated_at?: string;
}

export default function UserDashboard() {
  // WebSocket connection state - prepared for real-time features
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [websckt, setWebsckt] = useState<WebSocket | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [isConnected, setIsConnected] = useState<boolean>(false);

  const clientId = AuthManager.getUser()?.id;
  useEffect(() => {
    if (!clientId) {
      console.warn("No client ID available for WebSocket connection");
      return;
    }

    const url = `ws://localhost:8000/ws/${clientId}`;
    console.log(`Attempting to connect to WebSocket: ${url}`);

    const ws = new WebSocket(url);

    ws.onopen = () => {
      console.log("WebSocket connected successfully");
      setIsConnected(true);
      ws.send("Connect");
    };

    ws.onmessage = (e) => {
      try {
        const message = JSON.parse(e.data);
        console.log("Received WebSocket message:", message);
      } catch (error) {
        console.error("Failed to parse WebSocket message:", error);
      }
    };

    ws.onerror = (error) => {
      console.error("WebSocket error:", error);
      setIsConnected(false);
    };

    ws.onclose = (event) => {
      console.log("WebSocket connection closed:", event.code, event.reason);
      setIsConnected(false);
    };

    setWebsckt(ws);

    // Cleanup function when component unmounts
    return () => {
      console.log("Cleaning up WebSocket connection");
      ws.close();
    };
  }, [clientId]);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStreams, setSelectedStreams] = useState<number[]>([]);
  const [streams, setStreams] = useState<Stream[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  const filteredStreams = streams.filter(stream =>
    stream.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const toggleStreamSelection = (streamId: number) => {
    setSelectedStreams(prev =>
      prev.includes(streamId)
        ? prev.filter(id => id !== streamId)
        : [...prev, streamId]
    );
  };

  const handleWatchSelected = () => {
    console.log("Watch selected streams:", selectedStreams);
  };

  // Helper function to map status numbers to status strings
  const getStatusString = (status: number): "live" | "offline" | "error" | "buffering" => {
    switch (status) {
      case 0: return "offline";
      case 1: return "buffering";
      case 2: return "live";
      case 3: return "buffering";
      case 4: return "error";
      default: return "offline";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Available Streams</h2>
          <p className="text-muted-foreground mt-1">Select streams to watch</p>
        </div>
        {selectedStreams.length > 0 && (
          <Button onClick={handleWatchSelected} data-testid="button-watch-selected">
            <Play className="w-4 h-4 mr-2" />
            Watch {selectedStreams.length} Stream{selectedStreams.length !== 1 ? 's' : ''}
          </Button>
        )}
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
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredStreams.map((stream) => (
                <div key={stream.id} className="relative">
                  <div
                    className={`absolute top-3 right-3 z-10 w-5 h-5 rounded flex items-center justify-center ${
                      selectedStreams.includes(stream.id) ? 'bg-primary' : 'bg-muted'
                    }`}
                    onClick={() => toggleStreamSelection(stream.id)}
                    data-testid={`checkbox-stream-${stream.id}`}
                  >
                    <Checkbox
                      checked={selectedStreams.includes(stream.id)}
                      onCheckedChange={() => toggleStreamSelection(stream.id)}
                    />
                  </div>
                  <StreamCard
                    id={stream.id.toString()}
                    title={stream.name}
                    status={getStatusString(stream.status)}
                    hasAudio={true} // Default to true since we don't have this field in the backend
                    showControls={false}
                    onPlay={() => console.log("Play stream", stream.id)}
                  />
                  <p className="text-xs text-muted-foreground mt-2">
                    Stream ID: {stream.id}
                  </p>
                </div>
              ))}
            </div>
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
