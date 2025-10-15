import { useState, useEffect, useCallback } from "react"; 
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Plus,
  Edit,
  Trash2,
  Radio,  
  Users
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox"; 
import { api } from "@/lib/api"; 

// Stream Interface
interface Stream {
  id: number;
  name: string;
  input_protocol: "SRT" | "RTMP";
  input_url: string;
  stream_key?: string;
  output_protocol: "HLS" | "DASH" | "WebRTC" | "RTMP" | "SRT";
  output_url: string;
  status: number; // Backend uses integer status codes
  tenant_id?: number;
  encryption?: boolean;
  audio_enabled: boolean;
  created_at?: string;
  updated_at?: string;
  owner_id?: number; // Add this field from backend response
}  

export default function GlobalManagerStreams() {
  const { toast } = useToast();

  // Input Management State
  const [inputs, setInputs] = useState<Stream[]>([]);
  const [isLoadingInputs, setIsLoadingInputs] = useState(true);

  const [isInputDialogOpen, setIsInputDialogOpen] = useState(false);
  const [editingInput, setEditingInput] = useState<Stream | null>(null);
  const [inputForm, setInputForm] = useState<Partial<Stream>>({
    name: "",
    input_protocol: "RTMP",
    output_protocol: "HLS",
    input_url: "",
    output_url: "",
    stream_key: "",
    encryption: false,
    audio_enabled: true,
  });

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

  // Input Management Functions
  const handleOpenInputDialog = (input?: Stream) => {
    if (input) {
      setEditingInput(input);
      setInputForm(input);
    } else {
      setEditingInput(null);
      setInputForm({
        name: "",
        input_protocol: "RTMP",
        output_protocol: "HLS",
        input_url:"",
        output_url:"",
        stream_key:"",
        encryption: false,
        audio_enabled: true,
      });
    }
    setIsInputDialogOpen(true);
  };

  const handleSaveInput = async () => {
    if (!inputForm.name) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    try {
      if (editingInput) {
        // Update existing input
        await api.updateStream(editingInput.id, {
          name: inputForm.name,
          input_protocol: inputForm.input_protocol,
          output_protocol: inputForm.output_protocol,
          input_url: inputForm.input_url,
          output_url: inputForm.output_url,
          stream_key: inputForm.stream_key,
          encryption: inputForm.encryption,
          audio_enabled: inputForm.audio_enabled,
        });
        toast({
          title: "Input Updated",
          description: `${inputForm.name} has been updated successfully`,
        });
      } else {
        // Create new input
        await api.createStream({
          name: inputForm.name,
          input_protocol: inputForm.input_protocol,
          output_protocol: inputForm.output_protocol,
          input_url: inputForm.input_url,
          output_url: inputForm.output_url,
          stream_key: inputForm.stream_key,
          encryption: inputForm.encryption,
          audio_enabled: inputForm.audio_enabled,
        });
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
    }
  };

  const handleDeleteInput = async (inputId: number) => {
    const input = inputs.find(i => i.id === inputId);
    try {
      await api.deleteStream(inputId);
      toast({
        title: "Input Deleted",
        description: `${input?.name} has been removed`,
      });
      loadStreams();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to delete input stream",
        variant: "destructive",
      });
    }
  };

  const handleTestConnection = (inputId: number) => {
    const input = inputs.find(i => i.id === inputId);
    toast({
      title: "Testing Connection",
      description: `Testing connection to ${input?.name}...`,
    });
    // Simulate test
    setTimeout(() => {
      toast({
        title: "Connection Test Result",
        description: "Connection successful!",
      });
    }, 2000);
  };  

  return (
    <div className="p-8 space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Stream Management</h2>
          <p className="text-muted-foreground mt-1">
            Manage input sources and output destinations for your streams
          </p>
        </div> 
        <Button onClick={() => handleOpenInputDialog()}  className="ml-4">
          <Plus className="w-4 h-4 mr-2" />
          Add Stream
        </Button>
      </div>

      {/* Main Grid Layout - Two Components Side by Side */}
      <div className="grid grid-cols-1   gap-6">
        {/* Input Management Component */}
        <div className="space-y-3" style={{ backgroundColor: "white"}}>
              {isLoadingInputs ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Radio className="w-12 h-12 mx-auto mb-4 opacity-20 animate-pulse" />
                  <p>Loading input streams...</p>
                </div>
              ) : inputs.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Radio className="w-12 h-12 mx-auto mb-4 opacity-20" />
                  <p>No stream sources configured</p>
                  <Button onClick={() => handleOpenInputDialog()} variant="outline" className="mt-4" size="sm">
                    <Plus className="w-4 h-4 mr-2" />
                    Add First Stream
                  </Button>
                </div>
              ) : (
                inputs.map((input) => (
                  <div key={input.id} className="border rounded-lg p-4 space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="font-semibold">{input.name}</h4>
                        <span className="text-sm text-muted-foreground" style={{ marginRight: "10rem" }}>Input URL: {input.input_url}</span>
                        <span className="text-sm text-muted-foreground">Output URL: {input.output_url}</span>
                      </div>
                      <div className="flex gap-1">
                        <Button size="icon" variant="ghost" onClick={() => handleOpenInputDialog(input)}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button size="icon" variant="ghost" onClick={() => handleDeleteInput(input.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                    
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="secondary">{input.input_protocol}</Badge>
                      <Badge variant="secondary">{input.output_protocol}</Badge>
                      {input.encryption && <Badge variant="outline">🔒 Encrypted</Badge>}
                      {input.audio_enabled && <Badge variant="outline">🔊 Audio</Badge>}
                    </div>

                    <div className="flex items-center justify-between text-sm text-muted-foreground">
                      <div className="flex items-center gap-4">
                        {/* <span>Owner ID: {input.owner_id}</span>
                        <span className="flex items-center gap-1">
                          <LinkIcon className="w-3 h-3" />
                          {input.linked_outputs || 0} output{input.linked_outputs !== 1 ? "s" : ""}
                        </span> */}
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => handleTestConnection(input.id)}>
                          Test
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => handleTestConnection(input.id)}>
                          <Users className="w-3 h-3 mr-1" />
                          Assign
                        </Button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div> 
        {/* Output Management Component */}
        {/* <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Share2 className="w-5 h-5" />
                  Output Management
                </CardTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  {outputs.length} output destination{outputs.length !== 1 ? "s" : ""}
                </p>
              </div>
              <Button onClick={() => handleOpenOutputDialog()} size="sm">
                <Plus className="w-4 h-4 mr-2" />
                Add Output
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {isLoadingOutputs ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Share2 className="w-12 h-12 mx-auto mb-4 opacity-20 animate-pulse" />
                  <p>Loading output streams...</p>
                </div>
              ) : outputs.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Share2 className="w-12 h-12 mx-auto mb-4 opacity-20" />
                  <p>No output destinations configured</p>
                  <Button onClick={() => handleOpenOutputDialog()} variant="outline" className="mt-4" size="sm">
                    <Plus className="w-4 h-4 mr-2" />
                    Add First Output
                  </Button>
                </div>
              ) : (
                outputs.map((output) => (
                  <div key={output.id} className="border rounded-lg p-4 space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="font-semibold">{output.name}</h4>
                        <p className="text-sm text-muted-foreground">{output.target_url}</p>
                      </div>
                      <div className="flex gap-1">
                        <Button size="icon" variant="ghost" onClick={() => handleOpenOutputDialog(output)}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button size="icon" variant="ghost" onClick={() => handleDeleteOutput(output.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                    
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="secondary">{output.protocol}</Badge>
                      <StatusBadge status={output.status} />
                      {output.audio_enabled && <Badge variant="outline">🔊 Audio</Badge>}
                    </div>

                    <div className="flex items-center justify-between text-sm">
                      <div className="text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <LinkIcon className="w-3 h-3" />
                          Linked to: {getInputName(output.linked_input_id)}
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => handlePreviewOutput(output.id)}>
                          <Eye className="w-3 h-3 mr-1" />
                          Preview
                        </Button>
                        <Button size="sm" variant="outline">
                          <Share2 className="w-3 h-3 mr-1" />
                          Share
                        </Button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card> */}
      </div>
 
      {/* Input Form Dialog */}
      <Dialog open={isInputDialogOpen} onOpenChange={setIsInputDialogOpen}>
        <DialogContent className="sm:max-w-[800px]">
          <DialogHeader>
            <DialogTitle>{editingInput ? "Edit Stream Source" : "Add New Stream Source"}</DialogTitle>
            <DialogDescription>
              Configure the input and output stream source and connection settings
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex w-full gap-6">
            <div className="grid gap-4 py-4 flex-1">
              <div className="grid gap-2">
                <Label htmlFor="input-name">
                  Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="input-name"
                  placeholder="e.g., Main Camera Feed"
                  value={inputForm.name}
                  onChange={(e) => setInputForm({ ...inputForm, name: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="input-protocol">Input Protocol</Label>
                  <Select
                    value={inputForm.input_protocol}
                    onValueChange={(value: any) => setInputForm({ ...inputForm, input_protocol: value })}
                  >
                    <SelectTrigger id="input-protocol">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="RTMP">RTMP</SelectItem>
                      <SelectItem value="SRT">SRT</SelectItem> 
                    </SelectContent>
                  </Select>
                </div> 
                <div className="grid gap-2">
                <Label htmlFor="output-protocol">Output Protocol</Label>
                <Select
                  value={inputForm.output_protocol}
                  onValueChange={(value: any) => setInputForm({ ...inputForm, output_protocol: value })}
                >
                  <SelectTrigger id="output-protocol">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="HLS">HLS</SelectItem>
                    <SelectItem value="DASH">DASH</SelectItem>
                    <SelectItem value="WebRTC">WebRTC</SelectItem>
                    <SelectItem value="RTMP">RTMP</SelectItem>
                    <SelectItem value="SRT">SRT</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="input-url">
                  Input URL / IP Address <span className="text-destructive"></span>
                </Label>
                <Input
                  id="input-url"
                  placeholder="e.g., rtmp://source.example.com"
                  value={inputForm.input_url}
                  onChange={(e) => setInputForm({ ...inputForm, input_url: e.target.value })}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="output-url">
                  Target URL / CDN / Destination <span className="text-destructive"></span>
                </Label>
                <Input
                  id="output-url"
                  placeholder="e.g., https://cdn.example.com/hls/stream.m3u8"
                  value={inputForm.output_url}
                  onChange={(e) => setInputForm({ ...inputForm, output_url: e.target.value })}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="input-streamkey">Stream Key</Label>
                <Input
                  id="input-streamkey"
                  placeholder="e.g., live_stream_key_123"
                  value={inputForm.stream_key || ""}
                  onChange={(e) => setInputForm({ ...inputForm, stream_key: e.target.value })}
                />
              </div>

              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="input-encryption"
                    checked={inputForm.encryption}
                    onCheckedChange={(checked) => setInputForm({ ...inputForm, encryption: checked as boolean })}
                  />
                  <Label htmlFor="input-encryption">Enable Encryption</Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="input-audio"
                    checked={inputForm.audio_enabled}
                    onCheckedChange={(checked) => setInputForm({ ...inputForm, audio_enabled: checked as boolean })}
                  />
                  <Label htmlFor="input-audio">Enable Audio</Label>
                </div>
              </div>
            </div> 
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsInputDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveInput}>
              {editingInput ? "Update" : "Create"} 
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
 
    </div>
  );
}
