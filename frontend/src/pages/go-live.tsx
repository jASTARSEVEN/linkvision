import { useState, useEffect, useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import {
  Loader2,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast"; 
import { api } from "@/lib/api";
import { BroadcastPanel, type BroadcastPanelRef } from "@/components/BroadcastPanel";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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

interface StreamForm extends Partial<Stream> {
  input_protocol?: string;
  output_protocol?: string;
}

interface TenantOption {
  id: number;
  name: string;
}

interface ProtocolOption {
  value: string;
  label: string;
}

export default function GoLivePage() {
  const { toast } = useToast(); 
  
  // Protocol options
  const inputProtocolOptions: ProtocolOption[] = [
    { value: "WEBRTC", label: "WebRTC" } 
  ];

  const outputProtocolOptions: ProtocolOption[] = [
    { value: "WEBRTC", label: "WebRTC" } 
  ];
  
  const [inputForm, setInputForm] = useState<StreamForm>({
    name: "",
    input_url: "",
    output_url: "",
    input_protocol: "WEBRTC",
    output_protocol: "WEBRTC",
  });
  const [tenants, setTenants] = useState<TenantOption[]>([]);
  const [currentUsername, setCurrentUsername] = useState<string>("");
  const [isLoadingTenants, setIsLoadingTenants] = useState<boolean>(false);
  const [isSavingInput, setIsSavingInput] = useState<boolean>(false);
  const [isBroadcastDialogOpen, setIsBroadcastDialogOpen] = useState(false);
  const [newlyCreatedStream, setNewlyCreatedStream] = useState<Stream | null>(null);
  const broadcastPanelRef = useRef<BroadcastPanelRef>(null);

  // Data Loading Functions
  const loadStreams = useCallback(async () => {
    try {
      await api.getStreams(); 
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to load input streams",
        variant: "destructive",
      });
    }
  }, [toast]);

  // Load data on mount
  useEffect(() => {
    loadStreams();
  }, [loadStreams]);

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

  // Function to generate stream name
  const generateStreamName = useCallback((tenantId?: number, username?: string) => {
    const tenantName = tenants.find(t => t.id === tenantId)?.name || "";
    const user = username || currentUsername || "";
    const date = new Date().toISOString().split('T')[0]; // Format: YYYY-MM-DD
    return `${tenantName}${user}${date}`;
  }, [tenants, currentUsername]);

  // Load current user
  useEffect(() => {
    const loadCurrentUser = async () => {
      try {
        const user = await api.getCurrentUser();
        setCurrentUsername(user.username);
      } catch (error) {
        console.error("Failed to load current user:", error);
      }
    };
    loadCurrentUser();
  }, []);

  useEffect(() => {
    const loadTenants = async () => {
      try {
        setIsLoadingTenants(true);
        const data = await api.getMyTenants();
        const opts = (data || []).map((t: any) => ({ id: t.id, name: t.name }));
        setTenants(opts);
        // default tenant on create if not set
        if (opts.length > 0) {
          setInputForm((prev) => ({ ...prev, tenant_id: prev?.tenant_id ?? opts[0].id }));
        }
      } catch {
        // no toast here to avoid double noise; form still usable
      } finally {
        setIsLoadingTenants(false);
      }
    };
    loadTenants();
  }, []);

  // Update stream name when tenant or username changes
  useEffect(() => {
    if (inputForm.tenant_id && currentUsername && tenants.length > 0) {
      const generatedName = generateStreamName(inputForm.tenant_id, currentUsername);
      setInputForm((prev) => ({ ...prev, name: generatedName }));
    }
  }, [inputForm.tenant_id, currentUsername, tenants, generateStreamName]);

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
      // Create new input
      const stream = await api.createStream({
        name: inputForm.name,
        tenant_id: inputForm.tenant_id,
        input_protocol: inputForm.input_protocol,
        output_protocol: inputForm.output_protocol,
      }); 
      // If WEBRTC input protocol, open broadcast dialog
      if (inputForm.input_protocol === "WEBRTC" && stream.input_url_webRTC) {
        setNewlyCreatedStream(stream);
        setIsBroadcastDialogOpen(true);
      }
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
  
  return (
    <div className="min-h-screen flex items-center justify-center p-4 md:p-6 lg:p-8"> 
      {/* Add Stream Form (without Dialog wrapper) */}
      <Card className="shadow-sm w-full max-w-4xl">
          <CardContent className="p-5 md:p-6">
            <div className="mb-4 pb-4 border-b">
              <h3 className="text-lg md:text-xl font-semibold">Add New Live Stream</h3>
            </div>

            <div className="flex w-full gap-4 md:gap-6">
              <div className="grid gap-3 md:gap-4 py-2 md:py-4 flex-1">
                <div className="grid gap-3 md:gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="input-name" className="text-sm md:text-base text-foreground">
                      Name <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="input-name"
                      placeholder="e.g., Main Camera Feed"
                      value={inputForm.name}
                      onChange={(e) => setInputForm({ ...inputForm, name: e.target.value })}
                      className="text-sm md:text-base text-foreground bg-background"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="tenant-select" className="text-sm md:text-base text-foreground">Tenant <span className="text-destructive">*</span></Label>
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
                    <Label htmlFor="input-protocol-select" className="text-sm md:text-base text-foreground">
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
                    <Label htmlFor="output-protocol-select" className="text-sm md:text-base text-foreground">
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

            <div className="flex justify-end gap-2 mt-6 pt-4 border-t">
              <Button onClick={handleSaveInput} disabled={isSavingInput}>
                {isSavingInput && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Live Stream
              </Button>
            </div>
          </CardContent>
      </Card>

      {/* Broadcast Dialog for newly created streams */}
      <Dialog open={isBroadcastDialogOpen} onOpenChange={async (open) => {
        setIsBroadcastDialogOpen(open);
        // When dialog is closed, delete the stream
        if (!open && newlyCreatedStream) {
          try {
            await api.deleteStream(newlyCreatedStream.id);
            console.log("Stream deleted");
            setNewlyCreatedStream(null);
            loadStreams(); // Refresh the streams list
          } catch (error: any) {
            toast({
              title: "Error",
              description: error.message || "Failed to delete stream",
              variant: "destructive",
            });
          }
        }
      }}>
        <DialogContent className="border border-transparent max-w-2xl"> 
          {newlyCreatedStream && (
            <BroadcastPanel 
              ref={broadcastPanelRef}
              whipUrl={newlyCreatedStream.input_url_webRTC || ""}
              streamId={newlyCreatedStream.id}
              onStreamStart={() => {
                console.log("Stream started");
                setIsBroadcastDialogOpen(false);
              }}
              onStreamEnd={() => {
                console.log("Stream ended");
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
  