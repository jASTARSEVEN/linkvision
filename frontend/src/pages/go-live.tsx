import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Radio,
  Search,
  Copy,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast"; 
import { api } from "@/lib/api";
import HlsPlay from "@/components/HlsPlay";
import DashPlay from "@/components/DashPlay";  
// import { useWHIPClient } from "@/hooks/useWHIPClient";
// import PlaySection from "@/components/PlaySection"; 
import { Stream as StreamComponent } from "@cloudflare/stream-react";
import { useWebSocket } from "@/hooks/useWebSocket"; 
// Stream Interface
interface Stream {
  id: number;
  name: string;
  input_url: string;
  output_url: string;
  status: number; // Backend uses integer status codes
  tenant_id?: number;
  created_at?: string;
  updated_at?: string;
  input_uid?: string; // Unique identifier for the input stream
  input_protocol?: string;
  output_protocol?: string;
  output_status?: boolean;
  protocol?: string;
  input_url_rtmp: string;
  input_url_rtmp_streamkey: string;
  input_url_srt: string;
  input_url_srt_streamid: string;
  input_url_srt_passphrase: string;
  input_url_webRTC: string;
  hls_playback_url?: string;
  dash_playback_url?: string;
  webrtc_playback_url?: string;
  rtmp_playback_url?: string;
  srt_playback_url?: string;
  display_order?: number; // Display order for sorting
}
// Sortable Stream Card Component
interface SortableStreamCardProps {
  input: Stream;
  FieldWithCopy: ({ label, value }: { label: string; value: string }) => React.ReactElement;
}

function SortableStreamCard({ 
  input, 
  FieldWithCopy,
}: SortableStreamCardProps) { 

  return (
    <Card className="shadow-sm hover:shadow-md transition-shadow duration-200">
      <CardContent className="p-5 md:p-6">
        {/* Stream Header */}
        <div className="flex items-center justify-between mb-5 pb-1 border-b">
          <div className="flex items-center gap-2 min-w-0 pr-2"> 
            <div style={{ fontWeight: '750' }}>
              {input.name}
            </div>
          </div>
          <Button className="w-full sm:w-auto">
            Add Stream
          </Button>
        </div>
        <div className="grid grid-cols-1 gap-6">
          {/* Input Configuration Section */}
          <div className="space-y-4"> 
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
              <div className="space-y-4 col-span-3">
                {input.input_protocol === "RTMP" && (
                  <div className="bg-orange-50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-800/50 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <Radio className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                      <Label className="text-sm font-semibold text-orange-900 dark:text-orange-300">RTMP Input</Label>
                    </div>
                    <div className="space-y-3 text-xs md:text-sm">
                      {FieldWithCopy({ label: "", value: input.input_url_rtmp })}
                      {FieldWithCopy({ label: "Stream Key", value: input.input_url_rtmp_streamkey })}
                      {FieldWithCopy({ label: "Full Input URL", value: `${input.input_url_rtmp}${input.input_url_rtmp_streamkey}` })}
                    </div>
                  </div>
                )}

                {input.input_protocol === "SRT" && (
                  <div className="bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800/50 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <Radio className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                      <Label className="text-sm font-semibold text-blue-900 dark:text-blue-300">SRT Input</Label>
                    </div>
                    <div className="space-y-3 text-xs md:text-sm">
                      {FieldWithCopy({ label: "", value: input.input_url_srt })}
                      {FieldWithCopy({
                        label: "Full SRT Input URL",
                        value: `${input.input_url_srt}?passphrase=${input.input_url_srt_passphrase}&streamid=${input.input_url_srt_streamid}`
                      })}
                    </div>
                  </div>
                )}

                {input.input_protocol === "WEBRTC" && (
                  <div className="space-y-4">
                    <div className="rounded-lg p-4 border dark:[background-color:rgba(172,228,139,0.18)] dark:[border-color:rgba(172,228,139,0.45)]" style={{ backgroundColor: 'rgba(172, 228, 139, 0.12)', borderColor: 'rgba(172, 228, 139, 0.35)' }}>
                      <div className="flex items-center gap-2 mb-3">
                        <Radio className="w-4 h-4" style={{ color: '#ace48b' }} />
                        <Label className="text-sm font-semibold dark:[color:#ace48b]" style={{ color: '#5a7a42' }}>WebRTC Input</Label>
                      </div>
                      <div className="space-y-3 text-xs md:text-sm">
                        {FieldWithCopy({ label: " ", value: input.input_url_webRTC })}
                      </div>
                    </div> 
                  </div>
                )}

                {/* HLS Playback */}
                {input.protocol?.toUpperCase() === "HLS" && (
                  <div className={`rounded-lg p-4 ${
                    input.input_protocol === "RTMP" 
                      ? "bg-orange-50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-800/50" 
                      : input.input_protocol === "SRT"
                      ? "bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800/50"
                      : input.input_protocol === "WEBRTC"
                      ? "border dark:[background-color:rgba(172,228,139,0.18)] dark:[border-color:rgba(172,228,139,0.45)]"
                      : ""
                  }`} style={input.input_protocol === "WEBRTC" ? { backgroundColor: 'rgba(172, 228, 139, 0.12)', borderColor: 'rgba(172, 228, 139, 0.35)' } : undefined}>
                    <div className="flex items-center gap-2 mb-3">
                      <Radio className={`w-4 h-4 ${
                        input.input_protocol === "RTMP" 
                          ? "text-orange-600 dark:text-orange-400" 
                          : input.input_protocol === "SRT"
                          ? "text-blue-600 dark:text-blue-400"
                          : ""
                      }`} style={input.input_protocol === "WEBRTC" ? { color: '#ace48b' } : undefined} />
                      <Label className={`text-sm font-semibold ${
                        input.input_protocol === "RTMP" 
                          ? "text-orange-900 dark:text-orange-300" 
                          : input.input_protocol === "SRT"
                          ? "text-blue-900 dark:text-blue-300"
                          : input.input_protocol === "WEBRTC"
                          ? "dark:[color:#ace48b]"
                          : ""
                      }`} style={input.input_protocol === "WEBRTC" ? { color: '#5a7a42' } : undefined}>HLS Playback</Label>
                    </div>
                    <div className="space-y-3 text-xs md:text-sm">
                      {FieldWithCopy({ label: "", value: input.hls_playback_url || "" })}
                    </div>
                  </div>
                )}

                {/* DASH Playback */}
                {input.protocol?.toUpperCase() === "DASH" && (
                  <div className={`rounded-lg p-4 ${
                    input.input_protocol === "RTMP" 
                      ? "bg-orange-50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-800/50" 
                      : input.input_protocol === "SRT"
                      ? "bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800/50"
                      : input.input_protocol === "WEBRTC"
                      ? "border dark:[background-color:rgba(172,228,139,0.18)] dark:[border-color:rgba(172,228,139,0.45)]"
                      : ""
                  }`} style={input.input_protocol === "WEBRTC" ? { backgroundColor: 'rgba(172, 228, 139, 0.12)', borderColor: 'rgba(172, 228, 139, 0.35)' } : undefined}>
                    <div className="flex items-center gap-2 mb-3">
                      <Radio className={`w-4 h-4 ${
                        input.input_protocol === "RTMP" 
                          ? "text-orange-600 dark:text-orange-400" 
                          : input.input_protocol === "SRT"
                          ? "text-blue-600 dark:text-blue-400"
                          : ""
                      }`} style={input.input_protocol === "WEBRTC" ? { color: '#ace48b' } : undefined} />
                      <Label className={`text-sm font-semibold ${
                        input.input_protocol === "RTMP" 
                          ? "text-orange-900 dark:text-orange-300" 
                          : input.input_protocol === "SRT"
                          ? "text-blue-900 dark:text-blue-300"
                          : input.input_protocol === "WEBRTC"
                          ? "dark:[color:#ace48b]"
                          : ""
                      }`} style={input.input_protocol === "WEBRTC" ? { color: '#5a7a42' } : undefined}>DASH Playback</Label>
                    </div>
                    <div className="space-y-3 text-xs md:text-sm">
                      {FieldWithCopy({ label: "", value: input.dash_playback_url || "" })}
                    </div>
                  </div>
                )}

                {/* WebRTC Playback */}
                {input.protocol?.toUpperCase() === "WEBRTC" && (
                  <div className={`rounded-lg p-4 ${
                    input.input_protocol === "RTMP" 
                      ? "bg-orange-50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-800/50" 
                      : input.input_protocol === "SRT"
                      ? "bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800/50"
                      : input.input_protocol === "WEBRTC"
                      ? "border dark:[background-color:rgba(172,228,139,0.18)] dark:[border-color:rgba(172,228,139,0.45)]"
                      : ""
                  }`} style={input.input_protocol === "WEBRTC" ? { backgroundColor: 'rgba(172, 228, 139, 0.12)', borderColor: 'rgba(172, 228, 139, 0.35)' } : undefined}>
                    <div className="flex items-center gap-2 mb-3">
                      <Radio className={`w-4 h-4 ${
                        input.input_protocol === "RTMP" 
                          ? "text-orange-600 dark:text-orange-400" 
                          : input.input_protocol === "SRT"
                          ? "text-blue-600 dark:text-blue-400"
                          : ""
                      }`} style={input.input_protocol === "WEBRTC" ? { color: '#ace48b' } : undefined} />
                      <Label className={`text-sm font-semibold ${
                        input.input_protocol === "RTMP" 
                          ? "text-orange-900 dark:text-orange-300" 
                          : input.input_protocol === "SRT"
                          ? "text-blue-900 dark:text-blue-300"
                          : input.input_protocol === "WEBRTC"
                          ? "dark:[color:#ace48b]"
                          : ""
                      }`} style={input.input_protocol === "WEBRTC" ? { color: '#5a7a42' } : undefined}>WebRTC Playback</Label>
                    </div>
                    <div className="space-y-3 text-xs md:text-sm">
                      {FieldWithCopy({ label: "", value: input.webrtc_playback_url || "" })}
                    </div>
                  </div>
                )}

                {/* RTMP Playback */}
                {input.protocol?.toUpperCase() === "RTMP" && (
                  <div className={`rounded-lg p-4 ${
                    input.input_protocol === "RTMP" 
                      ? "bg-orange-50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-800/50" 
                      : input.input_protocol === "SRT"
                      ? "bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800/50"
                      : input.input_protocol === "WEBRTC"
                      ? "border dark:[background-color:rgba(172,228,139,0.18)] dark:[border-color:rgba(172,228,139,0.45)]"
                      : ""
                  }`} style={input.input_protocol === "WEBRTC" ? { backgroundColor: 'rgba(172, 228, 139, 0.12)', borderColor: 'rgba(172, 228, 139, 0.35)' } : undefined}>
                    <div className="flex items-center gap-2 mb-3">
                      <Radio className={`w-4 h-4 ${
                        input.input_protocol === "RTMP" 
                          ? "text-orange-600 dark:text-orange-400" 
                          : input.input_protocol === "SRT"
                          ? "text-blue-600 dark:text-blue-400"
                          : ""
                      }`} style={input.input_protocol === "WEBRTC" ? { color: '#ace48b' } : undefined} />
                      <Label className={`text-sm font-semibold ${
                        input.input_protocol === "RTMP" 
                          ? "text-orange-900 dark:text-orange-300" 
                          : input.input_protocol === "SRT"
                          ? "text-blue-900 dark:text-blue-300"
                          : input.input_protocol === "WEBRTC"
                          ? "dark:[color:#ace48b]"
                          : ""
                      }`} style={input.input_protocol === "WEBRTC" ? { color: '#5a7a42' } : undefined}>RTMP Playback</Label>
                    </div>
                    <div className="space-y-3 text-xs md:text-sm">
                      {FieldWithCopy({ label: "", value: input.rtmp_playback_url || "" })}
                    </div>
                  </div>
                )}

                {/* SRT Playback */}
                {input.protocol?.toUpperCase() === "SRT" && (
                  <div className={`rounded-lg p-4 ${
                    input.input_protocol === "RTMP" 
                      ? "bg-orange-50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-800/50" 
                      : input.input_protocol === "SRT"
                      ? "bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800/50"
                      : input.input_protocol === "WEBRTC"
                      ? "border dark:[background-color:rgba(172,228,139,0.18)] dark:[border-color:rgba(172,228,139,0.45)]"
                      : ""
                  }`} style={input.input_protocol === "WEBRTC" ? { backgroundColor: 'rgba(172, 228, 139, 0.12)', borderColor: 'rgba(172, 228, 139, 0.35)' } : undefined}>
                    <div className="flex items-center gap-2 mb-3">
                      <Radio className={`w-4 h-4 ${
                        input.input_protocol === "RTMP" 
                          ? "text-orange-600 dark:text-orange-400" 
                          : input.input_protocol === "SRT"
                          ? "text-blue-600 dark:text-blue-400"
                          : ""
                      }`} style={input.input_protocol === "WEBRTC" ? { color: '#ace48b' } : undefined} />
                      <Label className={`text-sm font-semibold ${
                        input.input_protocol === "RTMP" 
                          ? "text-orange-900 dark:text-orange-300" 
                          : input.input_protocol === "SRT"
                          ? "text-blue-900 dark:text-blue-300"
                          : input.input_protocol === "WEBRTC"
                          ? "dark:[color:#ace48b]"
                          : ""
                      }`} style={input.input_protocol === "WEBRTC" ? { color: '#5a7a42' } : undefined}>SRT Playback</Label>
                    </div>
                    <div className="space-y-3 text-xs md:text-sm">
                      {FieldWithCopy({ label: "", value: input.srt_playback_url || "" })}
                    </div>
                  </div>
                )}

                {/* Status message when no playback URLs yet */}
                {!input.protocol && (input.input_protocol === "RTMP" || input.input_protocol === "SRT") && (
                  <div className="bg-gray-50 dark:bg-gray-900/30 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                    <div className="flex items-center gap-2.5">
                      <Radio className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                      <span className="text-sm text-gray-600 dark:text-gray-400">
                        Playback URLs will be available when streaming starts
                      </span>
                    </div>
                  </div>
                )}

              </div>
              <div className="col-span-1" style={{display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                {input.input_protocol === "WEBRTC" && ( 
                  <StreamComponent controls src={input.input_uid || ""} className="w-full h-full" autoplay muted/>
                  // <PlaySection
                  //   thumbnailUrl={input.webrtc_playback_url}
                  //   status={input.output_status} 
                  // />
                )}
                {/* HLS Player */}
                {input.protocol?.toUpperCase() === "HLS" && input.hls_playback_url && (
                  <div className="overflow-hidden">
                    <HlsPlay thumbnailUrl={input.hls_playback_url} />
                  </div>
                )}

                {/* DASH Player */}
                {input.protocol?.toUpperCase() === "DASH" && input.dash_playback_url && (
                  <div className="overflow-hidden">
                    <DashPlay thumbnailUrl={input.dash_playback_url} />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function GoLivePage() {
  const { toast } = useToast(); 
  
  // Input Management State
  const [inputs, setInputs] = useState<Stream[]>([]);
  const [isLoadingInputs, setIsLoadingInputs] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // Data Loading Functions
  const loadStreams = useCallback(async () => {
    try {
      setIsLoadingInputs(true);
      const data = await api.getStreams();
      // Sort by display_order (from output_stream), then by id as fallback
      const sortedData = [...data].sort((a, b) => {
        const orderA = a.display_order ?? 999999;
        const orderB = b.display_order ?? 999999;
        if (orderA !== orderB) {
          return orderA - orderB;
        }
        return a.id - b.id;
      });
      setInputs(sortedData);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to load input streams",
        variant: "destructive",
      });
    } finally {
      setIsLoadingInputs(false);
    }
  }, [toast]);

  console.log("@inputs-inputs", inputs);
  // Load data on mount
  useEffect(() => {
    loadStreams();
  }, [loadStreams]);
  
  const [user, setUser] = useState<any | null>(null);
  // const [outputstreamstatus, setOutputstreamstatus] = useState<boolean>(false);
  
  useEffect(() => {
    const getUser = async () => {
      const user = await api.getCurrentUser();
      setUser(user);
    }
    getUser();
  }, []); 

  useWebSocket({
    userId: user?.id ?? null,
    enabled: user !== null && typeof user?.id === 'number',
    handlers: {
      onStreamStarted: () => {
      },
      onStreamStopped: () => {
      },
      onStreamStatusChanged: async (event: any) => {
        // Reload streams with proper sorting when status changes
        if(event.status === true) {
          loadStreams();
        } else {
          const data = await api.getStreams();
          // Sort by display_order (from output_stream), then by id as fallback
          const sortedData = [...data].sort((a, b) => {
            const orderA = a.display_order ?? 999999;
            const orderB = b.display_order ?? 999999;
            if (orderA !== orderB) {
              return orderA - orderB;
            }
            return a.id - b.id;
          });
          setInputs(sortedData);
        }
      },
      onOutputStreamCreated: () => {
        // Reload streams to get new output stream data
        loadStreams();
      },
    },
  });  
  // Copy functionality for streaming URLs
  const handleCopyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({ 
        title: "Copied", 
        description: `Copied to clipboard`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to copy to clipboard",
        variant: "destructive",
      });
    }
  };
 
  // Reusable field with copy button for displaying immutable values
  const FieldWithCopy = ({ label, value }: { label: string; value: string }) => (
    <div className="flex flex-col gap-1">
      {label !== "" && <Label className="text-xs md:text-sm text-foreground">{label}</Label>}
      
      <div className="flex items-center gap-2">
        <Input
          readOnly
          value={value}
          className="text-xs md:text-sm bg-muted text-foreground font-mono border-input"
        />
        <Button
          size="icon"
          variant="outline"
          className="h-8 w-8 md:h-9 md:w-9 shrink-0"
          onClick={() => handleCopyToClipboard(value || "")}
        >
          <Copy className="w-3 h-3 md:w-4 md:h-4" />
        </Button>
      </div>
    </div>
  );
 
 
  const filteredInputs = inputs.filter((input) => {
    const q = searchQuery.toLowerCase();
    return (
      input.name.toLowerCase().includes(q) ||
      input.input_url.toLowerCase().includes(q) ||
      input.output_url.toLowerCase().includes(q)
    );
  });
  

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-bold">Stream List</h2> 
        </div>  
      </div>

      <Card className="shadow-sm">
        <CardHeader className="pb-4">
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search streams..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 text-foreground bg-background"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          {isLoadingInputs ? (
            <div className="text-center py-8 text-muted-foreground">
              <Radio className="w-12 h-12 mx-auto mb-4 opacity-20 animate-pulse" />
              <p>Loading input streams...</p>
            </div>
          ) : filteredInputs.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <p className="text-lg font-medium">No streams found</p>
              <p className="text-sm mt-1">
                {searchQuery ? "Try adjusting your search" : "Click 'Add Stream' to create one"}
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {filteredInputs.map((input) => (
                <SortableStreamCard
                  input={input} 
                  FieldWithCopy={FieldWithCopy}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
  