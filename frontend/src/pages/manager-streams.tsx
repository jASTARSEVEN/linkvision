import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Plus,
  Radio,
  Loader2,
  Search,
  Copy,
  Trash2,
  Edit
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
// import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
// import { Checkbox } from "@/components/ui/checkbox";
import { api } from "@/lib/api";
import PublishSection from "@/components/PublishSection";
import HlsPlay from "@/components/HlsPlay";
import DashPlay from "@/components/DashPlay"; 
import PlaySection from "@/components/PlaySection";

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
  input_url_rtmp: string;
  input_url_rtmp_streamkey: string;
  input_url_srt: string;
  input_url_srt_streamid: string;
  input_url_srt_passphrase: string;
  input_url_webRTC: string;
}

// Stream Interface
interface PlaybackURL {
  id: number;
  protocol: string;
  hls_playback_url: string;
  dash_playback_url: string;
  webrtc_playback_url: string;
  rtmp_playback_url: string;
  srt_playback_url: string;
}

interface StreamForm extends Partial<Stream> {
  input_protocol?: string;
  output_protocol?: string;
  // Additional form-specific fields can be added here
}

interface TenantOption {
  id: number;
  name: string;
}

interface ProtocolOption {
  value: string;
  label: string;
}

export default function GlobalManagerStreams() {
  const { toast } = useToast();

  // Protocol options
  const inputProtocolOptions: ProtocolOption[] = [
    { value: "RTMP", label: "RTMP" },
    { value: "SRT", label: "SRT" },
    { value: "WEBRTC", label: "WebRTC" }
  ];

  const outputProtocolOptions: ProtocolOption[] = [
    { value: "HLS", label: "HLS" },
    { value: "DASH", label: "DASH" },
    { value: "RTMP", label: "RTMP" },
    { value: "SRT", label: "SRT" },
    { value: "WEBRTC", label: "WebRTC" }
  ];

  // Input Management State
  const [inputs, setInputs] = useState<Stream[]>([]);
  const [isLoadingInputs, setIsLoadingInputs] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  const [isInputDialogOpen, setIsInputDialogOpen] = useState(false);
  const [editingInput, setEditingInput] = useState<Stream | null>(null);
  const [inputForm, setInputForm] = useState<StreamForm>({
    name: "",
    input_url: "",
    output_url: "",
    input_protocol: "RTMP",
    output_protocol: "HLS",
  });
  const [tenants, setTenants] = useState<TenantOption[]>([]);
  const [isLoadingTenants, setIsLoadingTenants] = useState<boolean>(false);
  const [isSavingInput, setIsSavingInput] = useState<boolean>(false);
  const [isDeletingInput, setIsDeletingInput] = useState<boolean>(false);

  // Delete confirmation dialog state
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [inputToDelete, setInputToDelete] = useState<Stream | null>(null);

  const [playbackURLs, setPlaybackURLs] = useState<PlaybackURL[]>([]);
  const [isLoadingPlaybackURLs, setIsLoadingPlaybackURLs] = useState(false);

  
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

    ws.onopen = () => console.log("Connected to stream updates");
    ws.onmessage = (msg) => {
      const data = JSON.parse(msg.data);
      if (data.event === "sstatream_rted") {
        console.log("🎥 Stream started:", data);
      } else if (data.event === "stream_stopped") {
        console.log("🛑 Stream stopped:", data);
      } else if (data.event === "output_stream_updated") {
        console.log("🔄 Output stream updated:", data);
        // Update playbackURLs state directly with the new data
        if (data.output_stream) {
          setPlaybackURLs(prevURLs => {
            // Remove existing entry for this output stream if it exists
            const filteredURLs = prevURLs.filter(url => url.id === data.output_stream.id);
            console.log("🔄 filteredURLs#prevURLs", filteredURLs, prevURLs);
            // Add the updated output stream data
            if (data.output_stream.hls_playback_url || data.output_stream.dash_playback_url || data.output_stream.webrtc_playback_url || data.output_stream.rtmp_playback_url || data.output_stream.srt_playback_url) {
              const updatedPlaybackURL: PlaybackURL = {
                id: data.output_stream.id,
                protocol: data.output_stream.protocol || filteredURLs[0].protocol,
                hls_playback_url: data.output_stream.hls_playback_url || "",
                dash_playback_url: data.output_stream.dash_playback_url || "",
                webrtc_playback_url: data.output_stream.webrtc_playback_url || "",
                rtmp_playback_url: data.output_stream.rtmp_playback_url || "",
                srt_playback_url: data.output_stream.srt_playback_url || ""
              };
              return [...filteredURLs, updatedPlaybackURL];
            }

            return filteredURLs;
          });
        }

        toast({
          title: "Streaming Configuration Updated",
          description: `Playback URLs Updated`,
        });

        window.location.reload();
      } else if (data.event === "output_stream_created") {
        console.log("✨ Output stream created:", data);
        // Fetch new output stream data
        loadOutputStreams();
      }
    };
    ws.onclose = () => console.log("Disconnected");

    return () => ws.close();
  }, []);
  
  // Data Loading Functions
  const loadStreams = useCallback(async () => {
    try {
      setIsLoadingInputs(true);
      const data = await api.getStreams();
      console.log("@data#", data);
      setInputs(data);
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

  // Load output stream data (playback URLs) for all input streams
  const loadOutputStreams = useCallback(async () => {
    if (inputs.length === 0) return;

    try {
      setIsLoadingPlaybackURLs(true);
      const playbackURLsData: PlaybackURL[] = [];

      // For each input stream, fetch its corresponding output stream data
      for (const input of inputs) {
        try {
          if (input.tenant_id && input.input_uid) {
            const outputStream = await api.getOutputStreamByTenantInput(input.tenant_id, input.input_uid);

            // Convert output stream data to PlaybackURL format
            if (outputStream && (outputStream.hls_playback_url || outputStream.dash_playback_url || outputStream.webrtc_playback_url)) {
              playbackURLsData.push({
                id: outputStream.input_uid,
                protocol: outputStream.protocol || "",
                hls_playback_url: outputStream.hls_playback_url || "",
                dash_playback_url: outputStream.dash_playback_url || "",
                webrtc_playback_url: outputStream.webrtc_playback_url || "",
                rtmp_playback_url: outputStream.rtmp_playback_url || "",
                srt_playback_url: outputStream.srt_playback_url || ""
              });
            }
          }
        } catch {
          // If output stream doesn't exist for this input, skip it
          console.log(`No output stream found for input ${input.id}`);
        }
      }

      setPlaybackURLs(playbackURLsData);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to load playback URLs",
        variant: "destructive",
      });
    } finally {
      setIsLoadingPlaybackURLs(false);
    }
  }, [inputs, toast]); 

  // Load data on mount
  useEffect(() => {
    loadStreams();
  }, [loadStreams]);

  // Load output streams when inputs are loaded
  useEffect(() => {
    if (inputs.length > 0) {
      loadOutputStreams();
    }
  }, [inputs.length, loadOutputStreams]);

  // Input Management Functions
  const handleOpenInputDialog = (input?: Stream) => {
    if (input) {
      setEditingInput(input);
      setInputForm({
        ...input,
        input_protocol: input.input_protocol || "RTMP",
        output_protocol: input.output_protocol || "HLS",
      });
    } else {
      setEditingInput(null);
      setInputForm({
        name: "",
        input_url: "",
        output_url: "",
        input_protocol: "RTMP",
        output_protocol: "HLS",
      });
    }
    setIsInputDialogOpen(true);
  };

  // Get filtered output protocol options based on input protocol
  const getFilteredOutputOptions = () => {
    if (!inputForm.input_protocol) return outputProtocolOptions;

    if (inputForm.input_protocol === "WEBRTC") {
      return outputProtocolOptions.filter(option => option.value === "WEBRTC");
    } else if (inputForm.input_protocol === "RTMP" ) {
      return outputProtocolOptions.filter(option => option.value === "HLS" || option.value === "DASH" || option.value === "RTMP");
    } else if (inputForm.input_protocol === "SRT") {
      return outputProtocolOptions.filter(option => option.value === "HLS" || option.value === "DASH" || option.value === "SRT");
    }
    
    // Default fallback
    return outputProtocolOptions;
  };

  useEffect(() => {
    const loadTenants = async () => {
      try {
        setIsLoadingTenants(true);
        const data = await api.getMyTenants();
        const opts = (data || []).map((t: any) => ({ id: t.id, name: t.name }));
        setTenants(opts);
        // default tenant on create if not set
        if (!editingInput && opts.length > 0) {
          setInputForm((prev) => ({ ...prev, tenant_id: prev?.tenant_id ?? opts[0].id }));
        }
      } catch {
        // no toast here to avoid double noise; dialog still usable
      } finally {
        setIsLoadingTenants(false);
      }
    };
    if (isInputDialogOpen) {
      loadTenants();
    }
  }, [isInputDialogOpen, editingInput]);


  const handleSaveInput = async () => {
    if (!inputForm.name || !inputForm.input_protocol || !inputForm.output_protocol || !inputForm.tenant_id) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields: Name, Tenant",
        variant: "destructive",
      });
      return;
    }

    setIsSavingInput(true);
    try {
      if (editingInput) {
        // Update existing input
        await api.updateStream(editingInput.id, {
          name: inputForm.name,
          tenant_id: inputForm.tenant_id,
          input_protocol: inputForm.input_protocol,
          output_protocol: inputForm.output_protocol,
        });
        toast({
          title: "Streaming Configuration Updated",
          description: `${inputForm.name} has been updated successfully`,
        });
      } else {
        // Create new input
        const stream = await api.createStream({
          name: inputForm.name,
          tenant_id: inputForm.tenant_id,
          input_protocol: inputForm.input_protocol,
          output_protocol: inputForm.output_protocol,
        });
        if(inputForm.output_protocol === "HLS" || inputForm.output_protocol === "DASH") {
          api.watchStream(stream.input_uid, stream.tenant_id);
        }   
        toast({
          title: "Input Created",
          description: `${inputForm.name} has been created successfully`,
        });
      }
      setIsInputDialogOpen(false);
      loadStreams();
      // Reload output streams after stream operations
      setTimeout(() => loadOutputStreams(), 1000); // Small delay to allow backend processing
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to save input stream",
        variant: "destructive",
      });
    } finally {
      setIsSavingInput(false);
    }
  };


  const handleConfirmDelete = async () => {
    if (!inputToDelete) return;

    setIsDeletingInput(true);
    try {
      await api.deleteStream(inputToDelete.id);
      toast({
        title: "Input Deleted",
        description: `${inputToDelete.name} has been removed`,
      });
      setIsDeleteDialogOpen(false);
      setInputToDelete(null);
      loadStreams();
      // Reload output streams after stream deletion
      setTimeout(() => loadOutputStreams(), 1000); // Small delay to allow backend processing
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to delete input stream",
        variant: "destructive",
      });
    } finally {
      setIsDeletingInput(false);
    }
  };

  const handleDeleteInput = (input: Stream) => {
    setInputToDelete(input);
    setIsDeleteDialogOpen(true);
  };

  const handleCancelDelete = () => {
    setIsDeleteDialogOpen(false);
    setInputToDelete(null);
  };

  // Copy functionality for streaming URLs
  const handleCopyToClipboard = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({
        title: "Copied!",
        description: `${label} copied to clipboard`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to copy to clipboard",
        variant: "destructive",
      });
    }
  };
 
 
  const filteredInputs = inputs.filter((input) => {
    const q = searchQuery.toLowerCase();
    return (
      input.name.toLowerCase().includes(q) ||
      input.input_url.toLowerCase().includes(q) ||
      input.output_url.toLowerCase().includes(q)
    );
  });
  
  console.log("@filteredInputs#playbackURLs", playbackURLs, playbackURLs.length);
  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-bold">Stream Management</h2>
          <p className="text-muted-foreground mt-2 text-sm md:text-base">
            Manage input sources and output destinations for your streams
          </p>
        </div> 
        <Button onClick={() => handleOpenInputDialog()} className="w-full sm:w-auto">
          <Plus className="w-4 h-4 mr-2" />
          Add Stream
        </Button>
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
                className="pl-9"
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
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-6 overflow-hidden">
              {/* Input Streams Column */}
              <div className="space-y-5 lg:col-span-2">
                <div className="flex items-center gap-2 mb-3">
                  <div className="h-2.5 w-2.5 bg-blue-500 rounded-full"></div>
                  <h3 className="text-lg md:text-xl font-semibold text-gray-800">Input Streams</h3>
                  <span className="text-xs md:text-sm text-gray-500 bg-gray-100 px-2.5 py-1 rounded-full">
                    {filteredInputs.length}
                  </span>
                </div>

                {filteredInputs.map((input) => (
                  <Card key={input.id} className="shadow-sm hover:shadow-md transition-shadow duration-200 h-[45vh] flex flex-col">
                    <CardContent className="p-5 md:p-6 flex-1 overflow-y-auto">
                      {/* Stream Header */}
                      <div className="flex items-start justify-between mb-3 md:mb-4">
                        <div className="flex-1 min-w-0 pr-2">
                          <h4 className="text-base md:text-lg font-semibold text-gray-900 truncate mb-1">
                            {input.name}
                          </h4>
                          <div className="flex items-center gap-2 text-xs md:text-sm text-gray-500">
                            <div className="h-1.5 w-1.5 bg-green-400 rounded-full"></div>
                            <span>Ready for streaming</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <Button size="icon" variant="secondary" className="h-8 w-8 md:h-10 md:w-10" onClick={() => handleOpenInputDialog(input)}>
                            <Edit className="w-3 h-3 md:w-4 md:h-4" />
                          </Button>
                          <Button size="icon" variant="secondary" className="h-8 w-8 md:h-10 md:w-10" onClick={() => handleDeleteInput(input)}>
                            <Trash2 className="w-3 h-3 md:w-4 md:h-4" />
                          </Button>
                        </div>
                      </div>
 

                      {/* Streaming URLs Grid */}
                      {input.input_protocol === "RTMP" && (
                        <div className="grid grid-cols-1 gap-3 mb-4"> 
                          <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                            <div className="flex items-center gap-2 mb-3">
                              <Radio className="w-4 h-4 text-orange-600" />
                              <Label className="text-sm font-semibold text-orange-800">RTMP Configuration</Label>
                            </div>
                            <div className="space-y-3 text-xs md:text-sm">
                              <div className="flex flex-col gap-1">
                                <span className="font-medium text-orange-700">URL:</span>
                                <span className="text-orange-600 break-all text-xs bg-white px-2 py-1 rounded border">
                                  {input.input_url_rtmp}
                                </span>
                              </div>
                              <div className="flex flex-col gap-1">
                                <span className="font-medium text-orange-700">Stream Key:</span>
                                <span className="text-orange-600 break-all text-xs bg-white px-2 py-1 rounded border">
                                  {input.input_url_rtmp_streamkey}
                                </span>
                              </div>
                              <div className="flex flex-col gap-1">
                                <span className="font-medium text-orange-700">RTMP Input URL:</span>
                                <span className="text-orange-600 break-all text-xs bg-white px-2 py-1 rounded border">
                                  {input.input_url_rtmp+input.input_url_rtmp_streamkey}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}   
                      {input.input_protocol === "SRT" && (
                        <div className="grid grid-cols-1 gap-3 mb-4"> 
                          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                            <div className="flex items-center gap-2 mb-3">
                              <Radio className="w-4 h-4 text-blue-600" />
                              <Label className="text-sm font-semibold text-blue-800">SRT Configuration</Label>
                            </div>
                            <div className="space-y-3 text-xs md:text-sm">
                              <div className="flex flex-col gap-1">
                                <span className="font-medium text-blue-700">URL:</span>
                                <span className="text-blue-600 break-all text-xs bg-white px-2 py-1 rounded border">
                                  {input.input_url_srt}
                                </span>
                              </div>  
                              <div className="flex flex-col gap-1"> 
                                <span className="font-medium text-blue-700">SRT Input URL:</span>
                                <span className="text-blue-600 break-all text-xs bg-white px-2 py-1 rounded border">
                                  {input.input_url_srt+'?passphrase='+input.input_url_srt_passphrase+'&streamid='+input.input_url_srt_streamid}
                                </span> 
                              </div>
                            </div>
                          </div>
                        </div>
                      )}   
                      {input.input_protocol === "WEBRTC" && (
                        <div className="grid grid-cols-1 gap-3 mb-4"> 
                        <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                          <div className="flex items-center gap-2 mb-3">
                            <Radio className="w-4 h-4 text-purple-600" />
                            <Label className="text-sm font-semibold text-purple-800">WebRTC Configuration</Label>
                          </div>
                          <div className="flex flex-col gap-2 text-xs md:text-sm">
                            <span className="font-medium text-purple-700">URL:</span>
                            <span className="text-purple-600 break-all text-xs bg-white px-2 py-1 rounded border">
                              {input.input_url_webRTC}
                            </span>
                          </div>
                        </div>
                      </div>
                      )}
                      {/* Status Section */}
                      {(input.input_protocol === "RTMP" || input.input_protocol === "SRT") && (
                      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mt-4">
                        <div className="flex items-center gap-2.5">
                          <Loader2 className="w-4 h-4 text-gray-400 animate-spin" />
                          <span className="text-sm text-gray-600">
                            {isLoadingPlaybackURLs ? (
                              "Loading playback URLs..."
                            ) : (
                              "Playback URLs will be available when streaming starts"
                            )}
                          </span>
                        </div>
                      </div>
                      )}
                      {input.input_protocol === "WEBRTC" && (
                      <div className="w-full flex flex-col mt-4">
                        <PublishSection thumbnailUrl={input.input_url_webRTC} />
                      </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Playback URLs Column */}
              <div className="space-y-5 col-span-1">
                <div className="flex items-center gap-2 mb-3">
                  <div className="h-2.5 w-2.5 bg-green-500 rounded-full"></div>
                  <h3 className="text-lg md:text-xl font-semibold text-gray-800">Playback URLs</h3>
                  <span className="text-xs md:text-sm text-gray-500 bg-gray-100 px-2.5 py-1 rounded-full">
                    {playbackURLs.length}
                  </span>
                </div>

                {playbackURLs.length === 0 ? (
                  <Card className="shadow-sm h-[45vh] flex items-center">
                    <CardContent className="p-8 text-center w-full">
                      <div className="text-gray-400 mb-3">
                        <Radio className="w-12 h-12 mx-auto opacity-20" />
                      </div>
                      <p className="text-gray-500 text-sm md:text-base">No active playback URLs</p>
                      <p className="text-xs md:text-sm text-gray-400 mt-2"> 
                        Start streaming to generate playback URLs
                      </p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="grid grid-cols-1 gap-5">
                    {playbackURLs.map((playbackURL: PlaybackURL) => (
                      <Card key={playbackURL.id} className="shadow-sm hover:shadow-md transition-shadow duration-200 h-[45vh] flex flex-col">
                        <CardContent className="p-5 md:p-6 pt-12 md:pt-16 flex-1 overflow-y-auto">
                          <div className="space-y-4">
                            {/* HLS Section */}
                            {playbackURL.protocol === "HLS" && (
                            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                              <div className="flex items-center justify-between mb-3">
                                <div className="flex items-center gap-2">
                                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                                  <Label className="text-sm font-semibold text-blue-800">HLS Playback</Label>
                                </div>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleCopyToClipboard(playbackURL.hls_playback_url || "", "HLS URL")}
                                  className="h-7 px-2 text-xs"
                                >
                                  <Copy className="w-3 h-3 mr-1" />
                                  Copy
                                </Button>
                              </div>
                              <div className="text-xs text-blue-600 break-all bg-white p-2 rounded border font-mono">
                                {playbackURL.hls_playback_url || "Not available"}
                              </div>
                              {playbackURL.hls_playback_url && (<HlsPlay thumbnailUrl={playbackURL.hls_playback_url }/>)}
                            </div>
                            )} 
                            {playbackURL.protocol === "DASH" && (
                            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                              <div className="flex items-center justify-between mb-3">
                                <div className="flex items-center gap-2">
                                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                                  <Label className="text-sm font-semibold text-green-800">DASH Playback</Label>
                                </div>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleCopyToClipboard(playbackURL.dash_playback_url || "", "DASH URL")}
                                  className="h-7 px-2 text-xs"
                                >
                                  <Copy className="w-3 h-3 mr-1" />
                                  Copy
                                </Button>
                              </div>
                              <div className="text-xs text-green-600 break-all bg-white p-2 rounded border font-mono">
                                {playbackURL.dash_playback_url || "Not available"}
                              </div>
                              {playbackURL.dash_playback_url && (<DashPlay thumbnailUrl={playbackURL.dash_playback_url }/>)} 
                            </div> 
                            )}
                            {playbackURL.protocol === "WebRTC" && (
                            <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                              <div className="flex items-center justify-between mb-3">
                                <div className="flex items-center gap-2">
                                  <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                                  <Label className="text-sm font-semibold text-purple-800">WebRTC Playback</Label>
                                </div>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleCopyToClipboard(playbackURL.webrtc_playback_url, "WebRTC URL")}
                                  className="h-7 px-2 text-xs"
                                >
                                  <Copy className="w-3 h-3 mr-1" />
                                  Copy
                                </Button>
                              </div>
                              <div className="text-xs text-purple-600 break-all bg-white p-2 rounded border font-mono">
                                {playbackURL.webrtc_playback_url || "Not available"}
                              </div> 
                              {playbackURL.webrtc_playback_url && (<PlaySection thumbnailUrl={playbackURL.webrtc_playback_url }/>)}
                            </div>
                            )} 
                            {playbackURL.protocol === "RTMP" && (
                              <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                              <div className="flex items-center justify-between mb-3">
                                <div className="flex items-center gap-2">
                                  <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                                  <Label className="text-sm font-semibold text-purple-800">RTMP Playback</Label>
                                </div>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleCopyToClipboard(playbackURL.rtmp_playback_url, "RTMP Playback URL")}
                                  className="h-7 px-2 text-xs"
                                >
                                  <Copy className="w-3 h-3 mr-1" />
                                  Copy
                                </Button>
                              </div>
                              <div className="text-xs text-purple-600 break-all bg-white p-2 rounded border font-mono">
                                {playbackURL.rtmp_playback_url || "Not available"}
                              </div>
                              </div>
                            )}
                            {playbackURL.protocol === "SRT" && (
                              <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                              <div className="flex items-center justify-between mb-3">
                                <div className="flex items-center gap-2">
                                  <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                                  <Label className="text-sm font-semibold text-purple-800">SRT Playback</Label>
                                </div>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleCopyToClipboard(playbackURL.srt_playback_url, "SRT Playback URL")}
                                  className="h-7 px-2 text-xs"
                                >
                                  <Copy className="w-3 h-3 mr-1" />
                                  Copy
                                </Button>
                              </div>
                              <div className="text-xs text-purple-600 break-all bg-white p-2 rounded border font-mono">
                                {playbackURL.srt_playback_url || "Not available"}
                              </div>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
 
      {/* Input Form Dialog */}
      <Dialog open={isInputDialogOpen} onOpenChange={setIsInputDialogOpen}>
        <DialogContent className="w-[95vw] sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg md:text-xl">{editingInput ? "Edit Stream Source" : "Add New Stream Source"}</DialogTitle>
            <DialogDescription className="text-sm">
              Configure the input and output stream source and connection settings
            </DialogDescription>
          </DialogHeader>

          <div className="flex w-full gap-4 md:gap-6">
            <div className="grid gap-3 md:gap-4 py-2 md:py-4 flex-1">
              <div className="grid gap-3 md:gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="input-name" className="text-sm md:text-base">
                    Name <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="input-name"
                    placeholder="e.g., Main Camera Feed"
                    value={inputForm.name}
                    onChange={(e) => setInputForm({ ...inputForm, name: e.target.value })}
                    className="text-sm md:text-base"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="tenant-select" className="text-sm md:text-base">Tenant <span className="text-destructive">*</span></Label>
                  <Select
                    value={inputForm.tenant_id ? String(inputForm.tenant_id) : undefined}
                    onValueChange={(value: string) => setInputForm({ ...inputForm, tenant_id: Number(value) })}
                  >
                    <SelectTrigger id="tenant-select" className="text-sm md:text-base">
                      <SelectValue placeholder={isLoadingTenants ? "Loading tenants..." : "Select tenant"} />
                    </SelectTrigger>
                    <SelectContent>
                      {tenants.map((t) => (
                        <SelectItem key={t.id} value={String(t.id)}>
                          {t.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="input-protocol-select" className="text-sm md:text-base">
                    Input Protocol  
                  </Label>
                  <Select
                    value={inputForm.input_protocol}
                    onValueChange={(value: string) => {
                      const newInputProtocol = value;
                      let newOutputProtocol = inputForm.output_protocol;

                      // Auto-adjust output protocol based on input protocol
                      if (newInputProtocol === "WEBRTC") {
                        newOutputProtocol = "WEBRTC";
                      } else if (newInputProtocol === "RTMP" || newInputProtocol === "SRT") {
                        // If current output protocol is not compatible, switch to HLS
                        if (newOutputProtocol === "WEBRTC") {
                          newOutputProtocol = "HLS";
                        }
                      }

                      setInputForm({
                        ...inputForm,
                        input_protocol: newInputProtocol,
                        output_protocol: newOutputProtocol
                      });
                    }}
                  >
                    <SelectTrigger id="input-protocol-select" className="text-sm md:text-base">
                      <SelectValue placeholder="Select input protocol" />
                    </SelectTrigger>
                    <SelectContent>
                      {inputProtocolOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="output-protocol-select" className="text-sm md:text-base">
                    Output Protocol  
                  </Label>
                  <Select
                    value={inputForm.output_protocol}
                    onValueChange={(value: string) => setInputForm({ ...inputForm, output_protocol: value })}
                  >
                    <SelectTrigger id="output-protocol-select" className="text-sm md:text-base">
                      <SelectValue placeholder="Select output protocol" />
                    </SelectTrigger>
                    <SelectContent>
                      {getFilteredOutputOptions().map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsInputDialogOpen(false)} disabled={isSavingInput}>
              Cancel
            </Button>
            <Button onClick={handleSaveInput} disabled={isSavingInput}>
              {isSavingInput && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {editingInput ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog> 

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="w-[95vw] sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle className="text-lg md:text-xl">Confirm Deletion</DialogTitle>
            <DialogDescription className="text-sm">
              Are you sure you want to delete the stream source "{inputToDelete?.name}"?
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <Button variant="outline" onClick={handleCancelDelete} disabled={isDeletingInput}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleConfirmDelete} disabled={isDeletingInput}>
              {isDeletingInput && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
 
    </div>
  );
}
  