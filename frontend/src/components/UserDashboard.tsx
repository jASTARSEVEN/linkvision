import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Play, Video } from "lucide-react";
import { useState, useEffect } from "react";
import StreamCard from "./StreamCard";
import { Checkbox } from "@/components/ui/checkbox";
import { AuthManager } from "@/lib/auth";

interface Stream {
  id: string;
  title: string;
  status: "live" | "offline" | "error" | "buffering";
  hasAudio: boolean;
  tenant: string;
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
  const [selectedStreams, setSelectedStreams] = useState<string[]>([]);

  // todo: remove mock functionality
  const mockStreams: Stream[] = [
    { id: "stream-001", title: "Main Event Camera", status: "live", hasAudio: true, tenant: "Acme Corp" },
    { id: "stream-002", title: "Backup Feed", status: "live", hasAudio: false, tenant: "Acme Corp" },
    { id: "stream-003", title: "Conference Room A", status: "offline", hasAudio: true, tenant: "TechStart" },
    { id: "stream-004", title: "Production Floor", status: "live", hasAudio: true, tenant: "Acme Corp" },
  ];

  const filteredStreams = mockStreams.filter(stream =>
    stream.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const toggleStreamSelection = (streamId: string) => {
    setSelectedStreams(prev =>
      prev.includes(streamId)
        ? prev.filter(id => id !== streamId)
        : [...prev, streamId]
    );
  };

  const handleWatchSelected = () => {
    console.log("Watch selected streams:", selectedStreams);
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
                  id={stream.id}
                  title={stream.title}
                  status={stream.status}
                  hasAudio={stream.hasAudio}
                  showControls={false}
                  onPlay={() => console.log("Play stream", stream.id)}
                />
                <p className="text-xs text-muted-foreground mt-2">{stream.tenant}</p>
              </div>
            ))}
          </div>

          {filteredStreams.length === 0 && (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-muted rounded-lg mx-auto flex items-center justify-center mb-4">
                <Video className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="font-semibold mb-2">No streams found</h3>
              <p className="text-sm text-muted-foreground">
                Try adjusting your search query
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
