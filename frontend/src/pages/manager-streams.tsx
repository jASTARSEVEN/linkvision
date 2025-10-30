import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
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
  Edit,
  MoreHorizontal
} from "lucide-react";
// import { Play, Square, Loader2 as LoaderIcon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
// import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { api } from "@/lib/api";
import HlsPlay from "@/components/HlsPlay";
import DashPlay from "@/components/DashPlay";  
// import { useWHIPClient } from "@/hooks/useWHIPClient";
import PlaySection from "@/components/PlaySection";
import PublishSection from "@/components/PublishSection";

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
  const [isNarrow, setIsNarrow] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia('(max-width: 499px)');
    const onChange = () => setIsNarrow(mql.matches);
    onChange();
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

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
  
  // WebRTC control button for header
  // function WebRTCPublishButton({
  //   tenantId,
  //   publishUrl,
  //   uid,
  // }: { tenantId?: number; publishUrl?: string; uid?: string }) {
  //   const { start, stop, isActive } = useWHIPClient(); 
  //   const [isPublishing, setIsPublishing] = useState(false);
  //   const [isStopping, setIsStopping] = useState(false);
  //   const [outputStreamStatus, setOutputStreamStatus] = useState<boolean>(false);
  //   const videoRef = useRef<HTMLVideoElement>(null);
  //   useEffect(() => {
  //     const fetchOutputStreamStatus = async () => {
  //       if (!uid || !tenantId) {
  //         console.log('Missing uid or tenantId, skipping status fetch');
  //         return;
  //       }
  
  //       try {
  //         const outputStream = await api.getOutputStreamByTenantInput(tenantId, uid); 
  //         if (outputStream && typeof outputStream.status === 'boolean') {
  //           if (outputStream.status) {
  //             setOutputStreamStatus(outputStream.status); 
  //           }  
  //           console.log('Fetched output stream status:', outputStream.status);
  //         }
  //       } catch (error: any) {
  //         // handleStopPublish()
  //         // Output stream might not exist yet, which is fine
  //         console.log('Could not fetch output stream status:', error?.message || error);
  //         setOutputStreamStatus(false);
  //       }
  //     };
  
  //     fetchOutputStreamStatus();
  //   }, [uid, tenantId]);

  //   useEffect(() => {
  //     // Derive WebSocket URL from API base URL or use env variable
  //     const getWebSocketUrl = () => {
  //       if (import.meta.env.VITE_WS_URL) {
  //         return import.meta.env.VITE_WS_URL;
  //       }
  //       const apiUrl = import.meta.env.VITE_API_URL || `https://${window.location.host}/api/v1`;
  //       // Convert http:// to ws:// and remove /api/v1
  //       const wsUrl = apiUrl.replace('https://', 'wss://').replace('/api/v1', '');
  //       return `${wsUrl}/ws/streams`;
  //     }; 
  //     const ws = new WebSocket(getWebSocketUrl());
  
  //     ws.onopen = () => {
  //       console.log("🟢 Connected to stream status updates");
  //     };
  
  //     ws.onmessage = async (msg) => {
  //       try {
  //         const data = JSON.parse(msg.data);
  //         console.log("📨 WebSocket message received:", data);
          
  //         if (data.event === "stream_status_changed") {
  //           console.log("🔄 Stream status changed:", data);
  //           if(data.stream_id === uid) {
  //             setOutputStreamStatus(data.status); 
  //           }
  //         }
  //       } catch (err) {
  //         console.error("Error parsing WebSocket message:", err);
  //       }
  //     };
  
  //     ws.onerror = (error) => {
  //       console.error("❌ WebSocket error:", error);
  //     };
  
  //     ws.onclose = () => {
  //       console.log("🔴 WebSocket disconnected");
  //     };
  
  //     // Cleanup on unmount
  //     return () => {
  //       ws.close();
  //     };
  //   }, []);

    
  //   const handleStart = async () => {
  //     if (!publishUrl) return;
  //     setIsPublishing(true);
  //     try {
  //       if (!videoRef.current) {
  //         const el = document.createElement('video');
  //         el.muted = true;
  //         el.playsInline = true;
  //           videoRef.current = el;
  //       }
  //       await start(publishUrl, videoRef.current);
  //     } finally {
  //       setIsPublishing(false);
  //     }
  //   };

  //   const handleStop = async () => {
  //     setIsStopping(true);
  //     setOutputStreamStatus(false);
  //     try {
  //       // Update backend output stream status=false using tenantId and input uid
  //       if (tenantId && uid) {
  //         try {
  //           const outputStream = await api.getOutputStreamByTenantInput(tenantId, uid);
  //           if (outputStream?.id) {
  //             await api.updateOutputStream(outputStream.id, { status: false });
  //           }
  //         } catch (e) {
  //           console.warn('Failed to update output stream status to false:', e);
  //         }
  //       }
  //       if (videoRef.current) {
  //         await stop(videoRef.current);
  //         videoRef.current = null;
  //       }
  //     } finally {
  //       setIsStopping(false);
  //     }
  //   };

  //   return (
  //     <>
  //       <button
  //         id={`toggle-publish-${uid}`}
  //         onClick={(outputStreamStatus || isActive()) ? handleStop : handleStart}
  //         disabled={isPublishing || isStopping}
  //         aria-label={(outputStreamStatus || isActive()) ? "Stop publishing" : "Start publishing"}
  //         className="h-9 w-auto px-3 md:h-10 inline-flex items-center justify-center rounded-md border border-white/20 text-white text-sm font-medium shadow-sm"
  //         style={{
  //           background: (outputStreamStatus || isActive()) ? "rgba(239, 68, 68, 0.9)" : "rgba(34, 197, 94, 0.9)",
  //         }}
  //       >
  //         {isPublishing ? (
  //           <LoaderIcon className="w-4 h-4 animate-spin" />
  //         ) : isStopping ? (
  //           <>
  //             <LoaderIcon className="w-4 h-4 animate-spin" /> 
  //           </>
  //         ) : (outputStreamStatus || isActive())? (
  //           <>
  //             <Square className="w-4 h-4" /> 
  //           </>
  //         ) : (
  //           <>
  //             <Play className="w-4 h-4" /> 
  //           </>
  //         )}
  //       </button>

  //       <video
  //         ref={videoRef}
  //         id="localVideo"
  //         autoPlay
  //         muted
  //         playsInline
  //         style={{ 
  //           width: '100%',
  //           height: '100%',
  //           objectFit: 'contain',
  //           display: 'none'
  //         }}
  //       /> 
  //     </>
  //   );
  // }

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
  
  // Data Loading Functions
  const loadStreams = useCallback(async () => {
    try {
      setIsLoadingInputs(true);
      const data = await api.getStreams(); 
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

  // Load data on mount
  useEffect(() => {
    loadStreams();
  }, [loadStreams]);

  // WebSocket connection for real-time stream updates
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
      if (data.event === "stream_started") {
        console.log("🎥 Stream started:", data);
      } else if (data.event === "stream_stopped") {
        console.log("🛑 Stream stopped:", data);
      } else if (data.event === "output_stream_updated") {
        console.log("🔄 Output stream updated:", data);
        
        toast({
          title: "Streaming Configuration Updated",
          description: `Playback URLs Updated`,
        });

        // Reload streams to get updated playback URLs
        loadStreams();
      } else if (data.event === "output_stream_created") {
        console.log("✨ Output stream created:", data);
        // Reload streams to get new output stream data
        loadStreams();
      }
    };
    ws.onclose = () => console.log("Disconnected");

    return () => ws.close();
  }, [loadStreams, toast]);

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
  const handleCopyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({ 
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
      {label !== "" && <Label className="text-xs md:text-sm">{label}</Label>}
      
      <div className="flex items-center gap-2">
        <Input
          readOnly
          value={value}
          className="text-xs md:text-sm bg-white font-mono"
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
  
  console.log("@filteredInputs#playbackURLs", filteredInputs);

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
            <div className="space-y-6">
              {filteredInputs.map((input) => (
                <Card key={input.id} className="shadow-sm hover:shadow-md transition-shadow duration-200">
                  <CardContent className="p-5 md:p-6">
                    {/* Stream Header */}
                    <div className="flex items-center justify-between mb-5 pb-1 border-b">
                      <div className="min-w-0 pr-2" style={{ fontWeight: '750' }}>
                        {input.name}
                      </div>
                      {isNarrow ? (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button size="icon" variant="secondary" className="h-9 w-9 md:h-10 md:w-10">
                              <MoreHorizontal className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-56">
                            <DropdownMenuItem asChild>
                              <div className="flex items-center gap-2 w-full">
                                <Checkbox
                                  id={`show-stream-${input.id}`}
                                  checked={Boolean(input.status)}
                                  onCheckedChange={async (checked) => {
                                    try {
                                      await api.updateStream(input.id, { status: Boolean(checked) });
                                      setInputs((prev) => prev.map((s) => s.id === input.id ? { ...s, status: checked ? 1 : 0 } : s));
                                    } catch (e: any) {
                                      toast({ title: "Error", description: e?.message || "Failed to update status", variant: "destructive" });
                                    }
                                  }}
                                />
                                <Label htmlFor={`show-stream-${input.id}`} className="text-xs md:text-sm">Show stream</Label>
                              </div>
                            </DropdownMenuItem>
                            {input.input_protocol === "WEBRTC" && (
                              <DropdownMenuItem asChild>
                                <div className="w-full">
                                  {/* <WebRTCPublishButton
                                    tenantId={input.tenant_id}
                                    publishUrl={input.input_url_webRTC}
                                    uid={input.input_uid}
                                  /> */}
                                  <PublishSection thumbnailUrl={input.input_url_webRTC || ""} uid={input.input_uid || ""} tenantId={input.tenant_id} />
                                </div>
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => handleOpenInputDialog(input)} className="cursor-pointer">
                              <Edit className="w-4 h-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleDeleteInput(input)} className="cursor-pointer">
                              <Trash2 className="w-4 h-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      ) : (
                        <div className="flex items-center gap-2 shrink-0">
                          <div className="flex items-center gap-2 mr-2">
                            <Checkbox
                              id={`show-stream-${input.id}`}
                              checked={Boolean(input.status)}
                              onCheckedChange={async (checked) => {
                                try {
                                  await api.updateStream(input.id, { status: Boolean(checked) });
                                  setInputs((prev) => prev.map((s) => s.id === input.id ? { ...s, status: checked ? 1 : 0 } : s));
                                } catch (e: any) {
                                  toast({ title: "Error", description: e?.message || "Failed to update status", variant: "destructive" });
                                }
                              }}
                            />
                            <Label htmlFor={`show-stream-${input.id}`} className="text-xs md:text-sm">Show stream</Label>
                          </div>
                          {input.input_protocol === "WEBRTC" && (
                            <>
                            {/* <WebRTCPublishButton
                              tenantId={input.tenant_id}
                              publishUrl={input.input_url_webRTC}
                              uid={input.input_uid}
                            /> */}
                            <PublishSection thumbnailUrl={input.input_url_webRTC || ""} uid={input.input_uid || ""} tenantId={input.tenant_id} />
                            </>
                          )}
                          <Button size="icon" variant="secondary" className="h-9 w-9 md:h-10 md:w-10" onClick={() => handleOpenInputDialog(input)}>
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button size="icon" variant="secondary" className="h-9 w-9 md:h-10 md:w-10" onClick={() => handleDeleteInput(input)}>
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-6">
                      {/* Input Configuration Section */}
                      <div className="space-y-4"> 
                        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
                          <div className="space-y-4 col-span-3">
                            {input.input_protocol === "RTMP" && (
                              <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                                <div className="flex items-center gap-2 mb-3">
                                  <Radio className="w-4 h-4 text-orange-600" />
                                  <Label className="text-sm font-semibold text-orange-800">RTMP Input</Label>
                                </div>
                                <div className="space-y-3 text-xs md:text-sm">
                                  {FieldWithCopy({ label: "", value: input.input_url_rtmp })}
                                  {FieldWithCopy({ label: "Stream Key", value: input.input_url_rtmp_streamkey })}
                                  {FieldWithCopy({ label: "Full Input URL", value: `${input.input_url_rtmp}${input.input_url_rtmp_streamkey}` })}
                                </div>
                              </div>
                            )}

                            {input.input_protocol === "SRT" && (
                              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                <div className="flex items-center gap-2 mb-3">
                                  <Radio className="w-4 h-4 text-blue-600" />
                                  <Label className="text-sm font-semibold text-blue-800">SRT Input</Label>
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
                                <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                                  <div className="flex items-center gap-2 mb-3">
                                    <Radio className="w-4 h-4 text-purple-600" />
                                    <Label className="text-sm font-semibold text-purple-800">WebRTC Input</Label>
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
                                  ? "bg-orange-50 border border-orange-200" 
                                  : input.input_protocol === "SRT"
                                  ? "bg-blue-50 border border-blue-200"
                                  : "bg-purple-50 border border-purple-200"
                              }`}>
                                <div className="flex items-center gap-2 mb-3">
                                  <Radio className={`w-4 h-4 ${
                                    input.input_protocol === "RTMP" 
                                      ? "text-orange-600" 
                                      : input.input_protocol === "SRT"
                                      ? "text-blue-600"
                                      : "text-purple-600"
                                  }`} />
                                  <Label className={`text-sm font-semibold ${
                                    input.input_protocol === "RTMP" 
                                      ? "text-orange-800" 
                                      : input.input_protocol === "SRT"
                                      ? "text-blue-800"
                                      : "text-purple-800"
                                  }`}>HLS Playback</Label>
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
                                  ? "bg-orange-50 border border-orange-200" 
                                  : input.input_protocol === "SRT"
                                  ? "bg-blue-50 border border-blue-200"
                                  : "bg-purple-50 border border-purple-200"
                              }`}>
                                <div className="flex items-center gap-2 mb-3">
                                  <Radio className={`w-4 h-4 ${
                                    input.input_protocol === "RTMP" 
                                      ? "text-orange-600" 
                                      : input.input_protocol === "SRT"
                                      ? "text-blue-600"
                                      : "text-purple-600"
                                  }`} />
                                  <Label className={`text-sm font-semibold ${
                                    input.input_protocol === "RTMP" 
                                      ? "text-orange-800" 
                                      : input.input_protocol === "SRT"
                                      ? "text-blue-800"
                                      : "text-purple-800"
                                  }`}>DASH Playback</Label>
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
                                  ? "bg-orange-50 border border-orange-200" 
                                  : input.input_protocol === "SRT"
                                  ? "bg-blue-50 border border-blue-200"
                                  : "bg-purple-50 border border-purple-200"
                              }`}>
                                <div className="flex items-center gap-2 mb-3">
                                  <Radio className={`w-4 h-4 ${
                                    input.input_protocol === "RTMP" 
                                      ? "text-orange-600" 
                                      : input.input_protocol === "SRT"
                                      ? "text-blue-600"
                                      : "text-purple-600"
                                  }`} />
                                  <Label className={`text-sm font-semibold ${
                                    input.input_protocol === "RTMP" 
                                      ? "text-orange-800" 
                                      : input.input_protocol === "SRT"
                                      ? "text-blue-800"
                                      : "text-purple-800"
                                  }`}>WebRTC Playback</Label>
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
                                  ? "bg-orange-50 border border-orange-200" 
                                  : input.input_protocol === "SRT"
                                  ? "bg-blue-50 border border-blue-200"
                                  : "bg-purple-50 border border-purple-200"
                              }`}>
                                <div className="flex items-center gap-2 mb-3">
                                  <Radio className={`w-4 h-4 ${
                                    input.input_protocol === "RTMP" 
                                      ? "text-orange-600" 
                                      : input.input_protocol === "SRT"
                                      ? "text-blue-600"
                                      : "text-purple-600"
                                  }`} />
                                  <Label className={`text-sm font-semibold ${
                                    input.input_protocol === "RTMP" 
                                      ? "text-orange-800" 
                                      : input.input_protocol === "SRT"
                                      ? "text-blue-800"
                                      : "text-purple-800"
                                  }`}>RTMP Playback</Label>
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
                                  ? "bg-orange-50 border border-orange-200" 
                                  : input.input_protocol === "SRT"
                                  ? "bg-blue-50 border border-blue-200"
                                  : "bg-purple-50 border border-purple-200"
                              }`}>
                                <div className="flex items-center gap-2 mb-3">
                                  <Radio className={`w-4 h-4 ${
                                    input.input_protocol === "RTMP" 
                                      ? "text-orange-600" 
                                      : input.input_protocol === "SRT"
                                      ? "text-blue-600"
                                      : "text-purple-600"
                                  }`} />
                                  <Label className={`text-sm font-semibold ${
                                    input.input_protocol === "RTMP" 
                                      ? "text-orange-800" 
                                      : input.input_protocol === "SRT"
                                      ? "text-blue-800"
                                      : "text-purple-800"
                                  }`}>SRT Playback</Label>
                                </div>
                                <div className="space-y-3 text-xs md:text-sm">
                                  {FieldWithCopy({ label: "", value: input.srt_playback_url || "" })}
                                </div>
                              </div>
                            )}

                            {/* Status message when no playback URLs yet */}
                            {!input.protocol && (input.input_protocol === "RTMP" || input.input_protocol === "SRT") && (
                              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                                <div className="flex items-center gap-2.5">
                                  <Radio className="w-4 h-4 text-gray-400" />
                                  <span className="text-sm text-gray-600">
                                    Playback URLs will be available when streaming starts
                                  </span>
                                </div>
                              </div>
                            )}

                          </div>
                          <div className="col-span-1" style={{ marginTop: '1rem',display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                            {input.input_protocol === "WEBRTC" && (
                              <PlaySection thumbnailUrl={input.webrtc_playback_url} />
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
              ))}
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
  