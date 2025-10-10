import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Plus, 
  Edit, 
  Trash2, 
  Radio, 
  Eye, 
  Share2, 
  CheckCircle2, 
  XCircle, 
  AlertCircle,
  Users,
  Link as LinkIcon
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";

// Input Stream Interface
interface InputStream {
  id: string;
  name: string;
  protocol: "SRT" | "RTMP";
  url: string;
  port: string;
  streamKey?: string;
  status: "online" | "offline" | "error";
  createdBy: string;
  linkedOutputs: number;
  latency?: number;
  encryption?: boolean;
  audioEnabled: boolean;
}

// Output Stream Interface
interface OutputStream {
  id: string;
  name: string;
  protocol: "HLS" | "DASH" | "WebRTC" | "RTMP" | "SRT";
  linkedInputId: string;
  targetUrl: string;
  status: "active" | "inactive" | "error";
  audioEnabled: boolean;
}

export default function GlobalManagerStreams() {
  const { toast } = useToast();

  // Input Management State
  const [inputs, setInputs] = useState<InputStream[]>([
    {
      id: "1",
      name: "Main Camera Feed",
      protocol: "RTMP",
      url: "rtmp://source.example.com",
      port: "1935",
      streamKey: "live_stream_key_123",
      status: "online",
      createdBy: "Admin",
      linkedOutputs: 2,
      latency: 2000,
      encryption: true,
      audioEnabled: true,
    },
    {
      id: "2",
      name: "Secondary Camera",
      protocol: "SRT",
      url: "srt://source2.example.com",
      port: "9000",
      status: "offline",
      createdBy: "Manager",
      linkedOutputs: 0,
      latency: 1000,
      encryption: false,
      audioEnabled: true,
    },
  ]);

  const [isInputDialogOpen, setIsInputDialogOpen] = useState(false);
  const [editingInput, setEditingInput] = useState<InputStream | null>(null);
  const [inputForm, setInputForm] = useState<Partial<InputStream>>({
    name: "",
    protocol: "RTMP",
    url: "",
    port: "",
    streamKey: "",
    latency: 2000,
    encryption: false,
    audioEnabled: true,
  });

  // Output Management State
  const [outputs, setOutputs] = useState<OutputStream[]>([
    {
      id: "1",
      name: "HLS Distribution",
      protocol: "HLS",
      linkedInputId: "1",
      targetUrl: "https://cdn.example.com/hls/stream.m3u8",
      status: "active",
      audioEnabled: true,
    },
    {
      id: "2",
      name: "WebRTC Preview",
      protocol: "WebRTC",
      linkedInputId: "1",
      targetUrl: "wss://webrtc.example.com/preview",
      status: "active",
      audioEnabled: true,
    },
  ]);

  const [isOutputDialogOpen, setIsOutputDialogOpen] = useState(false);
  const [editingOutput, setEditingOutput] = useState<OutputStream | null>(null);
  const [outputForm, setOutputForm] = useState<Partial<OutputStream>>({
    name: "",
    protocol: "HLS",
    linkedInputId: "",
    targetUrl: "",
    audioEnabled: true,
  });

  // Input Management Functions
  const handleOpenInputDialog = (input?: InputStream) => {
    if (input) {
      setEditingInput(input);
      setInputForm(input);
    } else {
      setEditingInput(null);
      setInputForm({
        name: "",
        protocol: "RTMP",
        url: "",
        port: "",
        streamKey: "",
        latency: 2000,
        encryption: false,
        audioEnabled: true,
      });
    }
    setIsInputDialogOpen(true);
  };

  const handleSaveInput = () => {
    if (!inputForm.name || !inputForm.url || !inputForm.port) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    if (editingInput) {
      // Update existing input
      setInputs(inputs.map(inp => 
        inp.id === editingInput.id 
          ? { ...inp, ...inputForm } as InputStream
          : inp
      ));
      toast({
        title: "Input Updated",
        description: `${inputForm.name} has been updated successfully`,
      });
    } else {
      // Create new input
      const newInput: InputStream = {
        id: Date.now().toString(),
        ...inputForm,
        status: "offline",
        createdBy: "Current User",
        linkedOutputs: 0,
      } as InputStream;
      setInputs([...inputs, newInput]);
      toast({
        title: "Input Created",
        description: `${inputForm.name} has been created successfully`,
      });
    }
    setIsInputDialogOpen(false);
  };

  const handleDeleteInput = (inputId: string) => {
    const input = inputs.find(i => i.id === inputId);
    setInputs(inputs.filter(i => i.id !== inputId));
    toast({
      title: "Input Deleted",
      description: `${input?.name} has been removed`,
    });
  };

  const handleTestConnection = (inputId: string) => {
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

  // Output Management Functions
  const handleOpenOutputDialog = (output?: OutputStream) => {
    if (output) {
      setEditingOutput(output);
      setOutputForm(output);
    } else {
      setEditingOutput(null);
      setOutputForm({
        name: "",
        protocol: "HLS",
        linkedInputId: "",
        targetUrl: "",
        audioEnabled: true,
      });
    }
    setIsOutputDialogOpen(true);
  };

  const handleSaveOutput = () => {
    if (!outputForm.name || !outputForm.linkedInputId || !outputForm.targetUrl) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    if (editingOutput) {
      // Update existing output
      setOutputs(outputs.map(out => 
        out.id === editingOutput.id 
          ? { ...out, ...outputForm } as OutputStream
          : out
      ));
      toast({
        title: "Output Updated",
        description: `${outputForm.name} has been updated successfully`,
      });
    } else {
      // Create new output
      const newOutput: OutputStream = {
        id: Date.now().toString(),
        ...outputForm,
        status: "inactive",
      } as OutputStream;
      setOutputs([...outputs, newOutput]);
      toast({
        title: "Output Created",
        description: `${outputForm.name} has been created successfully`,
      });
    }
    setIsOutputDialogOpen(false);
  };

  const handleDeleteOutput = (outputId: string) => {
    const output = outputs.find(o => o.id === outputId);
    setOutputs(outputs.filter(o => o.id !== outputId));
    toast({
      title: "Output Deleted",
      description: `${output?.name} has been removed`,
    });
  };

  const handlePreviewOutput = (outputId: string) => {
    const output = outputs.find(o => o.id === outputId);
    toast({
      title: "Preview Output",
      description: `Opening preview for ${output?.name}...`,
    });
  };

  // Get input name by ID
  const getInputName = (inputId: string) => {
    return inputs.find(i => i.id === inputId)?.name || "Unknown";
  };

  // Status badge component
  const StatusBadge = ({ status }: { status: string }) => {
    const statusConfig = {
      online: { icon: CheckCircle2, color: "bg-green-500/10 text-green-600 border-green-500/20" },
      active: { icon: CheckCircle2, color: "bg-green-500/10 text-green-600 border-green-500/20" },
      offline: { icon: XCircle, color: "bg-gray-500/10 text-gray-600 border-gray-500/20" },
      inactive: { icon: XCircle, color: "bg-gray-500/10 text-gray-600 border-gray-500/20" },
      error: { icon: AlertCircle, color: "bg-red-500/10 text-red-600 border-red-500/20" },
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.offline;
    const Icon = config.icon;

    return (
      <Badge variant="outline" className={config.color}>
        <Icon className="w-3 h-3 mr-1" />
        {status}
      </Badge>
    );
  };

  return (
    <div className="p-8 space-y-6">
      {/* Page Header */}
      <div>
        <h2 className="text-2xl font-bold">Stream Management</h2>
        <p className="text-muted-foreground mt-1">
          Manage input sources and output destinations for your streams
        </p>
      </div>

      {/* Main Grid Layout - Two Components Side by Side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Input Management Component */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Radio className="w-5 h-5" />
                  Input Management
                </CardTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  {inputs.length} input source{inputs.length !== 1 ? "s" : ""}
                </p>
              </div>
              <Button onClick={() => handleOpenInputDialog()} size="sm">
                <Plus className="w-4 h-4 mr-2" />
                Add Input
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {inputs.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Radio className="w-12 h-12 mx-auto mb-4 opacity-20" />
                  <p>No input sources configured</p>
                  <Button onClick={() => handleOpenInputDialog()} variant="outline" className="mt-4" size="sm">
                    <Plus className="w-4 h-4 mr-2" />
                    Add First Input
                  </Button>
                </div>
              ) : (
                inputs.map((input) => (
                  <div key={input.id} className="border rounded-lg p-4 space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="font-semibold">{input.name}</h4>
                        <p className="text-sm text-muted-foreground">{input.url}:{input.port}</p>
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
                      <Badge variant="secondary">{input.protocol}</Badge>
                      <StatusBadge status={input.status} />
                      {input.encryption && <Badge variant="outline">🔒 Encrypted</Badge>}
                      {input.audioEnabled && <Badge variant="outline">🔊 Audio</Badge>}
                    </div>

                    <div className="flex items-center justify-between text-sm text-muted-foreground">
                      <div className="flex items-center gap-4">
                        <span>Created by: {input.createdBy}</span>
                        <span className="flex items-center gap-1">
                          <LinkIcon className="w-3 h-3" />
                          {input.linkedOutputs} output{input.linkedOutputs !== 1 ? "s" : ""}
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => handleTestConnection(input.id)}>
                          Test
                        </Button>
                        <Button size="sm" variant="outline">
                          <Users className="w-3 h-3 mr-1" />
                          Assign
                        </Button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Output Management Component */}
        <Card>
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
              {outputs.length === 0 ? (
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
                        <p className="text-sm text-muted-foreground">{output.targetUrl}</p>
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
                      {output.audioEnabled && <Badge variant="outline">🔊 Audio</Badge>}
                    </div>

                    <div className="flex items-center justify-between text-sm">
                      <div className="text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <LinkIcon className="w-3 h-3" />
                          Linked to: {getInputName(output.linkedInputId)}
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
        </Card>
      </div>

      {/* Input Form Dialog */}
      <Dialog open={isInputDialogOpen} onOpenChange={setIsInputDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>{editingInput ? "Edit Input Source" : "Add New Input Source"}</DialogTitle>
            <DialogDescription>
              Configure the input stream source and connection settings
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="input-name">
                Input Name <span className="text-destructive">*</span>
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
                <Label htmlFor="input-protocol">Protocol</Label>
                <Select
                  value={inputForm.protocol}
                  onValueChange={(value: any) => setInputForm({ ...inputForm, protocol: value })}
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
                <Label htmlFor="input-port">
                  Port <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="input-port"
                  placeholder="e.g., 1935"
                  value={inputForm.port}
                  onChange={(e) => setInputForm({ ...inputForm, port: e.target.value })}
                />
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="input-url">
                URL / IP Address <span className="text-destructive">*</span>
              </Label>
              <Input
                id="input-url"
                placeholder="e.g., rtmp://source.example.com"
                value={inputForm.url}
                onChange={(e) => setInputForm({ ...inputForm, url: e.target.value })}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="input-streamkey">Stream Key (Optional)</Label>
              <Input
                id="input-streamkey"
                placeholder="e.g., live_stream_key_123"
                value={inputForm.streamKey || ""}
                onChange={(e) => setInputForm({ ...inputForm, streamKey: e.target.value })}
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
                  checked={inputForm.audioEnabled}
                  onCheckedChange={(checked) => setInputForm({ ...inputForm, audioEnabled: checked as boolean })}
                />
                <Label htmlFor="input-audio">Enable Audio</Label>
              </div>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsInputDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveInput}>
              {editingInput ? "Update" : "Create"} Input
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Output Form Dialog */}
      <Dialog open={isOutputDialogOpen} onOpenChange={setIsOutputDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>{editingOutput ? "Edit Output Destination" : "Add New Output Destination"}</DialogTitle>
            <DialogDescription>
              Configure the output stream destination and settings
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="output-name">
                Output Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="output-name"
                placeholder="e.g., HLS Distribution"
                value={outputForm.name}
                onChange={(e) => setOutputForm({ ...outputForm, name: e.target.value })}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="output-protocol">Output Protocol</Label>
              <Select
                value={outputForm.protocol}
                onValueChange={(value: any) => setOutputForm({ ...outputForm, protocol: value })}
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

            <div className="grid gap-2">
              <Label htmlFor="output-input">
                Associated Input Stream <span className="text-destructive">*</span>
              </Label>
              <Select
                value={outputForm.linkedInputId}
                onValueChange={(value) => setOutputForm({ ...outputForm, linkedInputId: value })}
              >
                <SelectTrigger id="output-input">
                  <SelectValue placeholder="Select input source" />
                </SelectTrigger>
                <SelectContent>
                  {inputs.map((input) => (
                    <SelectItem key={input.id} value={input.id}>
                      {input.name} ({input.protocol})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="output-url">
                Target URL / CDN / Destination <span className="text-destructive">*</span>
              </Label>
              <Input
                id="output-url"
                placeholder="e.g., https://cdn.example.com/hls/stream.m3u8"
                value={outputForm.targetUrl}
                onChange={(e) => setOutputForm({ ...outputForm, targetUrl: e.target.value })}
              />
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="output-audio"
                checked={outputForm.audioEnabled}
                onCheckedChange={(checked) => setOutputForm({ ...outputForm, audioEnabled: checked as boolean })}
              />
              <Label htmlFor="output-audio">Enable Audio</Label>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsOutputDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveOutput}>
              {editingOutput ? "Update" : "Create"} Output
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
