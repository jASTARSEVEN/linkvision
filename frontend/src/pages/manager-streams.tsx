import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Plus,
  Edit,
  Trash2,
  Radio, 
  Loader2,
  Search
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
// import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
// import { Checkbox } from "@/components/ui/checkbox";
import { api } from "@/lib/api"; 
import PublishSection from "@/components/PublishSection.tsx";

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
}

type InputProtocol = "RTMP" | "SRT" | "WEBRTC";
type OutputProtocol = "HLS" | "DASH" | "WEBRTC";

interface StreamForm extends Partial<Stream> {
  input_protocol?: InputProtocol;
  output_protocol?: OutputProtocol;
}

interface TenantOption {
  id: number;
  name: string;
}

export default function GlobalManagerStreams() {
  const { toast } = useToast();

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
      setInputForm({
        ...input,
        // Default protocols when editing if not present
        input_protocol: "RTMP",
        output_protocol: "HLS",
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
      } catch (e) {
        // no toast here to avoid double noise; dialog still usable
      } finally {
        setIsLoadingTenants(false);
      }
    };
    if (isInputDialogOpen) {
      loadTenants();
    }
  }, [isInputDialogOpen, editingInput]);

  const isValidProtocolPair = (inp?: InputProtocol, out?: OutputProtocol) => {
    if (!inp || !out) return false;
    if (inp === "WEBRTC") return out === "WEBRTC";
    // RTMP or SRT
    return out === "HLS" || out === "DASH";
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

    if (!isValidProtocolPair(inputForm.input_protocol, inputForm.output_protocol)) {
      toast({
        title: "Invalid Protocol Pair",
        description: "Input/Output protocol pairing is not allowed.",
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
          input_url: inputForm.input_url,
          output_url: inputForm.output_url, 
          tenant_id: inputForm.tenant_id,
        });
        toast({
          title: "Input Updated",
          description: `${inputForm.name} has been updated successfully`,
        });
      } else {
        // Create new input
        const stream = await api.createStream({
          name: inputForm.name, 
          input_protocol: inputForm.input_protocol, 
          output_protocol: inputForm.output_protocol,
          input_url: inputForm.input_url + "xxx",
          output_url: inputForm.output_url + "xxx", 
          tenant_id: inputForm.tenant_id,
        });
        console.log("@stream#", stream.input_uid);
        api.watchStream(stream.input_uid);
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
 
  const filteredInputs = inputs.filter((input) => {
    const q = searchQuery.toLowerCase();
    return (
      input.name.toLowerCase().includes(q) ||
      input.input_url.toLowerCase().includes(q) ||
      input.output_url.toLowerCase().includes(q)
    );
  });
 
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

      <Card>
        <CardHeader>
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
        <CardContent>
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
            <div className={`grid grid-cols-1 ${filteredInputs.length === 0 ? 'lg:grid-cols-1' : 'lg:grid-cols-2'} gap-6`}>
              <div className="space-y-3">
                {filteredInputs.filter((_, index) => index % 2 === 0).map((input) => (
                  // <div key={input.id} className="border rounded-lg p-4 space-y-3">
                  //   <div className="flex items-start justify-between">
                  //     <div className="w-full" style={{flexDirection: "column"}}>
                  //       <div className="relative bg-black rounded-lg shadow overflow-hidden border-l-4 border-blue-500">
                  //         <PublishSection thumbnailUrl={input.input_url} />
                  //         <div className="absolute top-2 left-2 bg-black/60 text-white text-sm px-2 py-1 rounded" style={{fontSize: "1.5rem"}}>
                  //           {input.name}
                  //         </div>
                  //         <div className="absolute top-2 right-2 flex gap-1">
                  //           <Button size="icon" variant="secondary" onClick={() => handleOpenInputDialog(input)}>
                  //             <Edit className="w-4 h-4" />
                  //           </Button>
                  //           <Button size="icon" variant="secondary" onClick={() => handleDeleteInput(input)}>
                  //             <Trash2 className="w-4 h-4" />
                  //           </Button>
                  //         </div>
                  //       </div>                     
                  //     </div>
                  //   </div>
                  // </div>
                  <div>Hello</div>
                ))}
              </div>
              <div className="space-y-3">
                {filteredInputs.filter((_, index) => index % 2 === 1).map((input) => (
                  <div key={input.id} className="border rounded-lg p-4 space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="w-full" style={{flexDirection: "column"}}>
                        <div className="relative bg-black rounded-lg shadow overflow-hidden border-l-4 border-blue-500">
                          <PublishSection thumbnailUrl={input.input_url} />
                          <div className="absolute top-2 left-2 bg-black/60 text-white text-sm px-2 py-1 rounded" style={{fontSize: "1.5rem"}}>
                            {input.name}
                          </div>
                          <div className="absolute top-2 right-2 flex gap-1">
                            <Button size="icon" variant="secondary" onClick={() => handleOpenInputDialog(input)}>
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button size="icon" variant="secondary" onClick={() => handleDeleteInput(input)}>
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>                     
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
 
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
              <div className="grid grid-cols-2 gap-4">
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
                <div className="grid gap-2">
                  <Label htmlFor="tenant-select">Tenant</Label>
                  <Select
                    value={inputForm.tenant_id ? String(inputForm.tenant_id) : undefined}
                    onValueChange={(value: string) => setInputForm({ ...inputForm, tenant_id: Number(value) })}
                  >
                    <SelectTrigger id="tenant-select">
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

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="input-protocol">Input Protocol</Label>
                  <Select
                    value={inputForm.input_protocol}
                    onValueChange={(value: InputProtocol) => {
                      // Auto-adjust output if pair becomes invalid
                      const nextInput = value;
                      let nextOutput = inputForm.output_protocol;
                      if (nextInput === "WEBRTC") {
                        nextOutput = "WEBRTC";
                      } else if (nextOutput === "WEBRTC") {
                        nextOutput = "HLS";
                      }
                      setInputForm({ ...inputForm, input_protocol: nextInput, output_protocol: nextOutput });
                    }}
                  >
                    <SelectTrigger id="input-protocol">
                      <SelectValue placeholder="Select input protocol" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="RTMP">RTMP</SelectItem>
                      <SelectItem value="SRT">SRT</SelectItem>
                      <SelectItem value="WEBRTC">WEBRTC</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="output-protocol">Output Protocol</Label>
                  <Select
                    value={inputForm.output_protocol}
                    onValueChange={(value: OutputProtocol) => setInputForm({ ...inputForm, output_protocol: value })}
                  >
                    <SelectTrigger id="output-protocol">
                      <SelectValue placeholder="Select output protocol" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="HLS" disabled={inputForm.input_protocol === "WEBRTC"}>HLS</SelectItem>
                      <SelectItem value="DASH" disabled={inputForm.input_protocol === "WEBRTC"}>DASH</SelectItem>
                      <SelectItem value="WEBRTC" disabled={inputForm.input_protocol !== "WEBRTC"}>WEBRTC</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="input-url">
                  Input URL <span className="text-destructive"></span>
                </Label>
                <Input
                  id="input-url"
                  placeholder="e.g., https://customer-example.cloudflarestream.com/xxx"
                  readOnly
                  value={inputForm.input_url}
                  onChange={(e) => setInputForm({ ...inputForm, input_url: e.target.value })}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="output-url">
                  Target URL <span className="text-destructive"></span>
                </Label>
                <Input
                  id="output-url"
                  placeholder="e.g., https://customer-example.cloudflarestream.com/xxx"
                  readOnly
                  value={inputForm.output_url}
                  onChange={(e) => setInputForm({ ...inputForm, output_url: e.target.value })}
                />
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
