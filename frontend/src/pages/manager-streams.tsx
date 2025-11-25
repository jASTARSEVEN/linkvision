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
  MoreHorizontal,
  GripVertical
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
// import PlaySection from "@/components/PlaySection"; 
import { Stream as StreamComponent } from "@cloudflare/stream-react";
import { useWebSocket } from "@/hooks/useWebSocket";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities"; 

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

// Sortable Stream Card Component
interface SortableStreamCardProps {
  input: Stream;
  isNarrow: boolean;
  onEdit: (input: Stream) => void;
  onDelete: (input: Stream) => void;
  onStatusChange: (input: Stream, checked: boolean) => Promise<void>;
  FieldWithCopy: ({ label, value }: { label: string; value: string }) => React.ReactElement;
}

function SortableStreamCard({ 
  input, 
  isNarrow, 
  onEdit, 
  onDelete, 
  onStatusChange,
  FieldWithCopy,
}: SortableStreamCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: input.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style}>
      <Card className="shadow-sm hover:shadow-md transition-shadow duration-200">
        <CardContent className="p-5 md:p-6">
          {/* Stream Header */}
          <div className="flex items-center justify-between mb-5 pb-1 border-b">
            <div className="flex items-center gap-2 min-w-0 pr-2">
              <button
                {...attributes}
                {...listeners}
                className="cursor-grab active:cursor-grabbing touch-none p-1 hover:bg-muted rounded"
                aria-label="Drag to reorder"
              >
                <GripVertical className="w-4 h-4 text-muted-foreground" />
              </button>
              <div style={{ fontWeight: '750' }}>
                {input.name}
              </div>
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
                          await onStatusChange(input, Boolean(checked));
                        }}
                      />
                      <Label htmlFor={`show-stream-${input.id}`} className="text-xs md:text-sm">Show stream</Label>
                    </div>
                  </DropdownMenuItem> 
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => onEdit(input)} className="cursor-pointer">
                    <Edit className="w-4 h-4" />
                    Edit
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onDelete(input)} className="cursor-pointer">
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
                      await onStatusChange(input, Boolean(checked));
                    }}
                  />
                  <Label htmlFor={`show-stream-${input.id}`} className="text-xs md:text-sm">Show stream</Label>
                </div> 
                <Button size="icon" variant="secondary" className="h-9 w-9 md:h-10 md:w-10" onClick={() => onEdit(input)}>
                  <Edit className="w-4 h-4" />
                </Button>
                <Button size="icon" variant="secondary" className="h-9 w-9 md:h-10 md:w-10" onClick={() => onDelete(input)}>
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
                    <StreamComponent controls src={input.input_uid || ""} className="w-full h-full" autoplay= {true}/>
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
    </div>
  );
}

export default function GlobalManagerStreams() {
  const { toast } = useToast();
  const [isNarrow, setIsNarrow] = useState(false);


  // useEffect(() => {
  //   api.getStreamsStatus().then((data) => {
  //     console.log("@data-data", data);
  //   });
  // }, []);

  useEffect(() => {
    const mql = window.matchMedia('(max-width: 499px)');
    const onChange = () => setIsNarrow(mql.matches);
    onChange();
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  // Protocol options
  const inputProtocolOptions: ProtocolOption[] = [
    { value: "WEBRTC", label: "WebRTC" },
    { value: "RTMP", label: "RTMP" },
    { value: "SRT", label: "SRT" }
  ];

  const outputProtocolOptions: ProtocolOption[] = [
    { value: "WEBRTC", label: "WebRTC" },
    { value: "HLS", label: "HLS" }, 
    { value: "DASH", label: "DASH" },
    { value: "RTMP", label: "RTMP" },
    { value: "SRT", label: "SRT" }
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
    input_protocol: "WEBRTC",
    output_protocol: "WEBRTC",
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

  // Drag and Drop sensors
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  console.log("@inputs-inputs---@@@", inputs);
  // Handle drag end event
  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = filteredInputs.findIndex((input) => input.id === active.id);
      const newIndex = filteredInputs.findIndex((input) => input.id === over.id);

      // Reorder the inputs array
      const newInputs = arrayMove(filteredInputs, oldIndex, newIndex);
      
      // Update local state
      setInputs((prev) => {
        const prevMap = new Map(prev.map((input) => [input.id, input]));
        return newInputs.map((input: Stream) => prevMap.get(input.id) || input);
      });

      // Update all affected output_streams with their new display_order
      try {
        const updatePromises = newInputs.map(async (stream: Stream, index: number) => {
          if (stream.input_uid && stream.tenant_id) {
            try {
              // Get the output stream for this input_uid
              const outputStream = await api.getOutputStreamByTenantInput(
                stream.tenant_id,
                stream.input_uid
              );
              
              if (outputStream && outputStream.id) {
                // Update the output stream with the new display_order
                await api.updateOutputStream(outputStream.id, {
                  display_order: index,
                });
              }
            } catch (error: any) {
              console.error(`Failed to update output stream for ${stream.name}:`, error);
              throw error;
            }
          }
        });

        // Wait for all updates to complete
        await Promise.all(updatePromises);
        
        // toast({
        //   title: "Success",
        //   description: "Stream order has been saved",
        // });
      } catch (error: any) {
        console.error("Failed to update stream order:", error);
        // toast({
        //   title: "Error",
        //   description: "Failed to save stream order. Please try again.",
        //   variant: "destructive",
        // });
        // Reload streams to revert to original order
        loadStreams();
      }
    }
  };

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

  // Input Management Functions 
  const handleOpenInputDialog = (input?: Stream) => {
    if (input) {
      setEditingInput(input);
      setInputForm({
        ...input,
        input_protocol: input.input_protocol || "WEBRTC",
        output_protocol: input.output_protocol || "WEBRTC",
      });
    } else {
      setEditingInput(null);
      setInputForm({
        name: "",
        input_url: "",
        output_url: "",
        input_protocol: "WEBRTC",
        output_protocol: "WEBRTC",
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

  // Handle status change
  const handleStatusChange = async (input: Stream, checked: boolean) => {
    try {
      await api.updateStream(input.id, { status: Boolean(checked) });
      setInputs((prev) => prev.map((s) => s.id === input.id ? { ...s, status: checked ? 1 : 0 } : s));
    } catch (e: any) {
      toast({ title: "Error", description: e?.message || "Failed to update status", variant: "destructive" });
    }
  };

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
          <h2 className="text-2xl md:text-3xl font-bold">Stream Management</h2>
          <p className="text-muted-foreground text-sm md:text-base">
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
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={filteredInputs.map((input) => input.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="space-y-6">
                  {filteredInputs.map((input) => (
                    <SortableStreamCard
                      key={input.id}
                      input={input}
                      isNarrow={isNarrow}
                      onEdit={handleOpenInputDialog}
                      onDelete={handleDeleteInput}
                      onStatusChange={handleStatusChange}
                      FieldWithCopy={FieldWithCopy}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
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
  