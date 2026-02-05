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

export default function GoLivePage() {
  const { toast } = useToast();  
  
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

  // Function to generate stream name
  const generateStreamName = useCallback((tenantId?: number, username?: string) => {
    const tenantName = tenants.find(t => t.id === tenantId)?.name || "";
    const user = username || currentUsername || "";
    const date = new Date().toISOString().split('T')[0]; // Format: YYYY-MM-DD
    return `${tenantName}-${user}-${date}`;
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

  // Handle page refresh/close when broadcast dialog is open - delete the stream
  useEffect(() => {
    if (!isBroadcastDialogOpen || !newlyCreatedStream) {
      return;
    }

    const handleBeforeUnload = () => {
      // Use fetch with keepalive to ensure the request completes even after page unload
      const token = localStorage.getItem('ligstream_access_token');
      fetch(`http://localhost:8000/api/v1/streams/${newlyCreatedStream.id}`, {
      // fetch(`https://${window.location.host}/api/v1/streams/${newlyCreatedStream.id}`, {
        method: 'DELETE',
        keepalive: true,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [isBroadcastDialogOpen, newlyCreatedStream]);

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
      <Card className="shadow-sm w-full max-w-xl">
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
        // When dialog is closing, stop broadcast first (turns off camera/mic)
        if (!open && newlyCreatedStream) {
          // Check if streaming before stopping (stopStreaming will set it to false)
          const wasStreaming = broadcastPanelRef.current?.isStreaming;
          
          // Stop streaming - this turns off camera/mic
          if (broadcastPanelRef.current) {
            await broadcastPanelRef.current.stopStreaming();
          }
          
          // If wasn't streaming, stopStreaming didn't delete the stream, so delete manually
          if (!wasStreaming) {
            try {
              await api.deleteStream(newlyCreatedStream.id);
              console.log("Stream deleted");
            } catch (error: any) {
              toast({
                title: "Error",
                description: error.message || "Failed to delete stream",
                variant: "destructive",
              });
            }
          }
          
          setNewlyCreatedStream(null);
          loadStreams(); // Refresh the streams list
        }
        setIsBroadcastDialogOpen(open);
      }}>
        <DialogContent className="border border-transparent max-w-2xl [&>button]:hidden"> 
          {newlyCreatedStream && (
            <BroadcastPanel 
              ref={broadcastPanelRef}
              whipUrl={newlyCreatedStream.input_url_webRTC || ""}
              streamId={newlyCreatedStream.id}
              onStreamStart={() => {
                console.log("Stream started");
                // setIsBroadcastDialogOpen(false);
              }}
              onStreamEnd={() => {
                console.log("Stream ended");
                setIsBroadcastDialogOpen(false); 
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
  