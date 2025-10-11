import { useState, useEffect, useCallback } from "react";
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
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { api } from "@/lib/api";
import type { UserResponse } from "@/lib/api";

// Input Stream Interface
interface InputStream {
  id: number;
  name: string;
  protocol: "SRT" | "RTMP";
  url: string;
  port: string;
  stream_key?: string;
  status: "online" | "offline" | "error";
  owner_id: number;
  tenant_id?: number;
  linked_outputs?: number;
  latency?: number;
  encryption?: boolean;
  audio_enabled: boolean;
  created_at?: string;
  updated_at?: string;
}

// Output Stream Interface
interface OutputStream {
  id: number;
  name: string;
  protocol: "HLS" | "DASH" | "WebRTC" | "RTMP" | "SRT";
  linked_input_id: number;
  target_url: string;
  status: "active" | "inactive" | "error";
  audio_enabled: boolean;
  owner_id: number;
  tenant_id?: number;
  created_at?: string;
  updated_at?: string;
}

// Stream User Assignment Interface
interface StreamUserAssignment {
  input_stream_id: number;
  user_id: number;
  assigned_at?: string;
}

export default function GlobalManagerStreams() {
  const { toast } = useToast();

  // Input Management State
  const [inputs, setInputs] = useState<InputStream[]>([]);
  const [isLoadingInputs, setIsLoadingInputs] = useState(true);

  const [isInputDialogOpen, setIsInputDialogOpen] = useState(false);
  const [editingInput, setEditingInput] = useState<InputStream | null>(null);
  const [inputForm, setInputForm] = useState<Partial<InputStream>>({
    name: "",
    protocol: "RTMP",
    url: "",
    port: "",
    stream_key: "",
    latency: 2000,
    encryption: false,
    audio_enabled: true,
  });

  // Output Management State
  const [outputs, setOutputs] = useState<OutputStream[]>([]);
  const [isLoadingOutputs, setIsLoadingOutputs] = useState(true);

  const [isOutputDialogOpen, setIsOutputDialogOpen] = useState(false);
  const [editingOutput, setEditingOutput] = useState<OutputStream | null>(null);
  const [outputForm, setOutputForm] = useState<Partial<OutputStream>>({
    name: "",
    protocol: "HLS",
    linked_input_id: undefined,
    target_url: "",
    audio_enabled: true,
  });

  // User Assignment State
  const [managedUsers, setManagedUsers] = useState<UserResponse[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [isAssignmentDialogOpen, setIsAssignmentDialogOpen] = useState(false);
  const [selectedInputStream, setSelectedInputStream] = useState<InputStream | null>(null);
  const [selectedUsers, setSelectedUsers] = useState<number[]>([]);
  const [streamAssignments, setStreamAssignments] = useState<StreamUserAssignment[]>([]);

  // Data Loading Functions
  const loadInputStreams = useCallback(async () => {
    try {
      setIsLoadingInputs(true);
      const data = await api.getInputStreams();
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

  const loadOutputStreams = useCallback(async () => {
    try {
      setIsLoadingOutputs(true);
      const data = await api.getOutputStreams();
      setOutputs(data);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to load output streams",
        variant: "destructive",
      });
    } finally {
      setIsLoadingOutputs(false);
    }
  }, [toast]);

  // Load data on mount
  useEffect(() => {
    loadInputStreams();
    loadOutputStreams();
  }, [loadInputStreams, loadOutputStreams]);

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
        stream_key: "",
        latency: 2000,
        encryption: false,
        audio_enabled: true,
      });
    }
    setIsInputDialogOpen(true);
  };

  const handleSaveInput = async () => {
    if (!inputForm.name || !inputForm.url || !inputForm.port) {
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
        await api.updateInputStream(editingInput.id, {
          name: inputForm.name,
          protocol: inputForm.protocol,
          url: inputForm.url,
          port: inputForm.port,
          stream_key: inputForm.stream_key,
          latency: inputForm.latency,
          encryption: inputForm.encryption,
          audio_enabled: inputForm.audio_enabled,
        });
        toast({
          title: "Input Updated",
          description: `${inputForm.name} has been updated successfully`,
        });
      } else {
        // Create new input
        await api.createInputStream({
          name: inputForm.name!,
          protocol: inputForm.protocol!,
          url: inputForm.url!,
          port: inputForm.port!,
          stream_key: inputForm.stream_key,
          latency: inputForm.latency,
          encryption: inputForm.encryption,
          audio_enabled: inputForm.audio_enabled,
        });
        toast({
          title: "Input Created",
          description: `${inputForm.name} has been created successfully`,
        });
      }
      setIsInputDialogOpen(false);
      loadInputStreams();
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
      await api.deleteInputStream(inputId);
      toast({
        title: "Input Deleted",
        description: `${input?.name} has been removed`,
      });
      loadInputStreams();
      loadOutputStreams(); // Reload outputs as they might be affected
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
        linked_input_id: undefined,
        target_url: "",
        audio_enabled: true,
      });
    }
    setIsOutputDialogOpen(true);
  };

  const handleSaveOutput = async () => {
    if (!outputForm.name || !outputForm.linked_input_id || !outputForm.target_url) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    try {
      if (editingOutput) {
        // Update existing output
        await api.updateOutputStream(editingOutput.id, {
          name: outputForm.name,
          protocol: outputForm.protocol,
          linked_input_id: outputForm.linked_input_id,
          target_url: outputForm.target_url,
          audio_enabled: outputForm.audio_enabled,
        });
        toast({
          title: "Output Updated",
          description: `${outputForm.name} has been updated successfully`,
        });
      } else {
        // Create new output
        await api.createOutputStream({
          name: outputForm.name!,
          protocol: outputForm.protocol!,
          linked_input_id: outputForm.linked_input_id!,
          target_url: outputForm.target_url!,
          audio_enabled: outputForm.audio_enabled,
        });
        toast({
          title: "Output Created",
          description: `${outputForm.name} has been created successfully`,
        });
      }
      setIsOutputDialogOpen(false);
      loadOutputStreams();
      loadInputStreams(); // Reload inputs to update linked count
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to save output stream",
        variant: "destructive",
      });
    }
  };

  const handleDeleteOutput = async (outputId: number) => {
    const output = outputs.find(o => o.id === outputId);
    try {
      await api.deleteOutputStream(outputId);
      toast({
        title: "Output Deleted",
        description: `${output?.name} has been removed`,
      });
      loadOutputStreams();
      loadInputStreams(); // Reload inputs to update linked count
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to delete output stream",
        variant: "destructive",
      });
    }
  };

  const handlePreviewOutput = (outputId: number) => {
    const output = outputs.find(o => o.id === outputId);
    toast({
      title: "Preview Output",
      description: `Opening preview for ${output?.name}...`,
    });
  };

  // Get input name by ID
  const getInputName = (inputId: number) => {
    return inputs.find(i => i.id === inputId)?.name || "Unknown";
  };

  // Load managed users for assignment
  const loadManagedUsers = async () => {
    try {
      setIsLoadingUsers(true);
      const users = await api.getMyManagedUsers(0, 1000);
      setManagedUsers(users);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to load managed users",
        variant: "destructive",
      });
    } finally {
      setIsLoadingUsers(false);
    }
  };

  // Handle opening assignment dialog
  const handleOpenAssignmentDialog = async (inputStream: InputStream) => {
    setSelectedInputStream(inputStream);
    await loadManagedUsers();

    // Load existing assignments for this stream
    const existingAssignments = streamAssignments.filter(
      assignment => assignment.input_stream_id === inputStream.id
    );
    setSelectedUsers(existingAssignments.map(a => a.user_id));

    setIsAssignmentDialogOpen(true);
  };

  // Handle user selection toggle
  const handleUserToggle = (userId: number) => {
    setSelectedUsers(prev =>
      prev.includes(userId)
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  // Handle saving user assignments
  const handleSaveAssignments = async () => {
    if (!selectedInputStream) return;

    try {
      // Remove existing assignments for this stream
      const filteredAssignments = streamAssignments.filter(
        assignment => assignment.input_stream_id !== selectedInputStream.id
      );

      // Add new assignments
      const newAssignments: StreamUserAssignment[] = selectedUsers.map(userId => ({
        input_stream_id: selectedInputStream.id,
        user_id: userId,
      }));

      setStreamAssignments([...filteredAssignments, ...newAssignments]);

      toast({
        title: "Assignments Updated",
        description: `Updated user assignments for ${selectedInputStream.name}`,
      });

      setIsAssignmentDialogOpen(false);
      setSelectedInputStream(null);
      setSelectedUsers([]);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update assignments",
        variant: "destructive",
      });
    }
  };

  // Get assigned users for a stream
  const getAssignedUsersForStream = (inputStreamId: number) => {
    const assignmentIds = streamAssignments
      .filter(assignment => assignment.input_stream_id === inputStreamId)
      .map(assignment => assignment.user_id);

    return managedUsers.filter(user => assignmentIds.includes(user.id));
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
              {isLoadingInputs ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Radio className="w-12 h-12 mx-auto mb-4 opacity-20 animate-pulse" />
                  <p>Loading input streams...</p>
                </div>
              ) : inputs.length === 0 ? (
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
                      {input.audio_enabled && <Badge variant="outline">🔊 Audio</Badge>}
                    </div>

                    {/* Display assigned users */}
                    {getAssignedUsersForStream(input.id).length > 0 && (
                      <div className="mt-3 p-2 bg-muted/50 rounded-md">
                        <div className="flex items-center gap-2 mb-2">
                          <Users className="w-3 h-3 text-muted-foreground" />
                          <span className="text-xs font-medium text-muted-foreground">
                            Assigned Users ({getAssignedUsersForStream(input.id).length})
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {getAssignedUsersForStream(input.id).slice(0, 3).map((user) => (
                            <Badge key={user.id} variant="outline" className="text-xs">
                              {user.username}
                            </Badge>
                          ))}
                          {getAssignedUsersForStream(input.id).length > 3 && (
                            <Badge variant="outline" className="text-xs">
                              +{getAssignedUsersForStream(input.id).length - 3} more
                            </Badge>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-between text-sm text-muted-foreground">
                      <div className="flex items-center gap-4">
                        <span>Owner ID: {input.owner_id}</span>
                        <span className="flex items-center gap-1">
                          <LinkIcon className="w-3 h-3" />
                          {input.linked_outputs || 0} output{input.linked_outputs !== 1 ? "s" : ""}
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => handleTestConnection(input.id)}>
                          Test
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => handleOpenAssignmentDialog(input)}>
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
        </Card>
      </div>

      {/* User Assignment Dialog */}
      <Dialog open={isAssignmentDialogOpen} onOpenChange={setIsAssignmentDialogOpen}>
        <DialogContent className="sm:max-w-[800px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              Assign Users to {selectedInputStream?.name}
            </DialogTitle>
            <DialogDescription>
              Select users who should have access to this input stream
            </DialogDescription>
          </DialogHeader>

          <div className="py-4">
            {isLoadingUsers ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
                <p className="text-sm text-muted-foreground mt-2">Loading users...</p>
              </div>
            ) : managedUsers.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Users className="w-12 h-12 mx-auto mb-4 opacity-20" />
                <p>No managed users available</p>
              </div>
            ) : (
              <div className="grid gap-3 max-h-96 overflow-y-auto">
                {managedUsers.map((user) => {
                  const isSelected = selectedUsers.includes(user.id);
                  const assignedUsers = getAssignedUsersForStream(selectedInputStream?.id || 0);
                  const isCurrentlyAssigned = assignedUsers.some(assignedUser => assignedUser.id === user.id);

                  return (
                    <div
                      key={user.id}
                      className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-primary/10 border-primary'
                          : 'hover:bg-accent'
                      }`}
                      onClick={() => handleUserToggle(user.id)}
                    >
                      <div className="flex items-center gap-3">
                        <Checkbox
                          checked={isSelected}
                          onChange={() => handleUserToggle(user.id)}
                        />
                        <Avatar className="w-8 h-8">
                          <AvatarFallback className="text-xs">
                            {user.username.substring(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium text-sm">{user.username}</p>
                          <p className="text-xs text-muted-foreground">{user.email}</p>
                          {user.full_name && (
                            <p className="text-xs text-muted-foreground">{user.full_name}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs">
                          {user.role}
                        </Badge>
                        <Badge
                          variant={user.is_active ? "default" : "secondary"}
                          className="text-xs"
                        >
                          {user.is_active ? "active" : "inactive"}
                        </Badge>
                        {isCurrentlyAssigned && (
                          <Badge variant="outline" className="text-xs bg-green-50 text-green-700">
                            Currently Assigned
                          </Badge>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAssignmentDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveAssignments}>
              Save Assignments ({selectedUsers.length} selected)
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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
                value={outputForm.linked_input_id?.toString()}
                onValueChange={(value) => setOutputForm({ ...outputForm, linked_input_id: parseInt(value) })}
              >
                <SelectTrigger id="output-input">
                  <SelectValue placeholder="Select input source" />
                </SelectTrigger>
                <SelectContent>
                  {inputs.map((input) => (
                    <SelectItem key={input.id} value={input.id.toString()}>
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
                value={outputForm.target_url}
                onChange={(e) => setOutputForm({ ...outputForm, target_url: e.target.value })}
              />
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="output-audio"
                checked={outputForm.audio_enabled}
                onCheckedChange={(checked) => setOutputForm({ ...outputForm, audio_enabled: checked as boolean })}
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
