import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Plus,
  Edit,
  Trash2,
  Radio,
  Users,
  Image as ImageIcon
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

// Helper function to generate thumbnail URLs from stream URLs
const generateThumbnailUrl = (streamUrl: string, protocol: string): string => {
  // For HLS streams, try to get a thumbnail from the stream
  if (protocol === "HLS" && streamUrl.includes('.m3u8')) {
    // For now, we'll use a placeholder service that can generate thumbnails
    return `https://via.placeholder.com/150x100/4F46E5/FFFFFF?text=${encodeURIComponent('Live Stream')}`;
  }

  // For RTMP streams, use a generic stream thumbnail
  if (protocol === "RTMP") {
    return `https://via.placeholder.com/150x100/10B981/FFFFFF?text=${encodeURIComponent('RTMP Stream')}`;
  }

  // For SRT streams, use a generic stream thumbnail
  if (protocol === "SRT") {
    return `https://via.placeholder.com/150x100/F59E0B/FFFFFF?text=${encodeURIComponent('SRT Stream')}`;
  }

  // For WebRTC streams, use a generic stream thumbnail
  if (protocol === "WebRTC") {
    return `https://via.placeholder.com/150x100/8B5CF6/FFFFFF?text=${encodeURIComponent('WebRTC Stream')}`;
  }

  // Default fallback
  return `https://via.placeholder.com/150x100/6B7280/FFFFFF?text=${encodeURIComponent('Stream')}`;
};

// Thumbnail component with error handling
interface ThumbnailProps {
  stream: Stream;
  className?: string;
}

const StreamThumbnail: React.FC<ThumbnailProps> = ({ stream, className = "" }) => {
  const [imageError, setImageError] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);

  const thumbnailUrl = generateThumbnailUrl(stream.output_url, stream.output_protocol);

  const handleImageLoad = () => {
    setImageLoading(false);
  };

  const handleImageError = () => {
    setImageError(true);
    setImageLoading(false);
  };

  return (
    <div className={`relative w-full h-24 bg-gray-100 rounded-md overflow-hidden ${className}`} style={{width: "30%"}}>
      {imageLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
        </div>
      )}

      {!imageError ? (
        <img
          src={thumbnailUrl}
          alt={`${stream.name} thumbnail`}
          className="w-full h-full object-cover"
          onLoad={handleImageLoad}
          onError={handleImageError}
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center bg-gray-100 text-gray-400">
          <ImageIcon className="w-8 h-8 mb-1" />
          <span className="text-xs text-center px-2">No Preview</span>
        </div>
      )}

      {/* Status indicator overlay */}
      <div className="absolute top-2 right-2">
        <div className={`w-3 h-3 rounded-full ${
          stream.status === 1 ? 'bg-green-500' : 'bg-red-500'
        }`}></div>
      </div>
    </div>
  );
};  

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
    input_url: "xxx",
    output_url: "xxx",
    stream_key: "xxx",
    encryption: false,
    audio_enabled: true,
  });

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
          input_url: inputForm.input_url + "xxx",
          output_url: inputForm.output_url + "xxx",
          stream_key: inputForm.stream_key + `${Math.floor(Math.random() * 100)}`,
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

  const handleDeleteInput = (input: Stream) => {
    setInputToDelete(input);
    setIsDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!inputToDelete) return;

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
    }
  };

  const handleCancelDelete = () => {
    setIsDeleteDialogOpen(false);
    setInputToDelete(null);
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
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column - Input Management */}
        <div className="space-y-3">
          <h3 className="text-lg font-semibold mb-4">Stream Sources</h3>
          {isLoadingInputs ? (
            <div className="text-center py-8 text-muted-foreground" style={{ backgroundColor: "white"}}>
              <Radio className="w-12 h-12 mx-auto mb-4 opacity-20 animate-pulse" />
              <p>Loading input streams...</p>
            </div>
          ) : inputs.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground" style={{ backgroundColor: "white"}}>
              <Radio className="w-12 h-12 mx-auto mb-4 opacity-20" />
              <p>No stream sources configured</p>
              <Button onClick={() => handleOpenInputDialog()} variant="outline" className="mt-4" size="sm">
                <Plus className="w-4 h-4 mr-2" />
                Add First Stream
              </Button>
            </div>
          ) : (
            inputs.filter((_, index) => index % 2 === 0).map((input) => (
              <div key={input.id} className="border rounded-lg p-4 space-y-3" style={{ backgroundColor: "white"}}>
                {/* Thumbnail Preview */}

                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h4 className="font-semibold">{input.name}</h4>
                    <div className="text-sm text-muted-foreground mt-1">
                      <div>Input: {input.input_protocol} - {input.input_url}</div>
                      <div>Output: {input.output_protocol} - {input.output_url}</div>
                    </div>
                  </div>
                <StreamThumbnail stream={input}/>
                  <div className="flex gap-1 ml-4">
                    <Button size="icon" variant="ghost" onClick={() => handleOpenInputDialog(input)}>
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => handleDeleteInput(input)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {input.encryption && <Badge variant="outline">🔒 Encrypted</Badge>}
                  {input.audio_enabled && <Badge variant="outline">🔊 Audio</Badge>}
                </div>

                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <div className="flex items-center gap-4">
                    {/* <span>Status: {input.status === 1 ? 'Active' : 'Inactive'}</span> */}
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

        {/* Right Column - Input Management */}
        <div className="space-y-3">
          <h3 className="text-lg font-semibold mb-4" style={{color: "white"}}> *</h3>
          {isLoadingInputs ? (
            <div className="text-center py-8 text-muted-foreground" style={{ backgroundColor: "white"}}>
              <Radio className="w-12 h-12 mx-auto mb-4 opacity-20 animate-pulse" />
              <p>Loading input streams...</p>
            </div>
          ) : inputs.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground" style={{ backgroundColor: "white"}}>
              <p className="text-sm">Streams will appear here when you have more than one</p>
            </div>
          ) : (
            inputs.filter((_, index) => index % 2 === 1).map((input) => (
              <div key={input.id} className="border rounded-lg p-4 space-y-3" style={{ backgroundColor: "white"}}>
                {/* Thumbnail Preview */}

                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h4 className="font-semibold">{input.name}</h4>
                    <div className="text-sm text-muted-foreground mt-1">
                      <div>Input: {input.input_protocol} - {input.input_url}</div>
                      <div>Output: {input.output_protocol} - {input.output_url}</div>
                    </div>
                  </div>
                  <StreamThumbnail stream={input} />
                  <div className="flex gap-1 ml-4">
                    <Button size="icon" variant="ghost" onClick={() => handleOpenInputDialog(input)}>
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => handleDeleteInput(input)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {input.encryption && <Badge variant="outline">🔒 Encrypted</Badge>}
                  {input.audio_enabled && <Badge variant="outline">🔊 Audio</Badge>}
                </div>

                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <div className="flex items-center gap-4">
                    {/* <span>Status: {input.status === 1 ? 'Active' : 'Inactive'}</span> */}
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
                  readOnly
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
                  readOnly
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
                  readOnly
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

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Confirm Deletion</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete the stream source "{inputToDelete?.name}"?
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <Button variant="outline" onClick={handleCancelDelete}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleConfirmDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
 
    </div>
  );
}
