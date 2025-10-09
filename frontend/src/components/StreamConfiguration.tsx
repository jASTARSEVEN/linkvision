import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Copy, Plus, Trash2 } from "lucide-react";
import { useState } from "react";

interface StreamConfigurationProps {
  streamId?: string;
  onSave?: (config: any) => void;
}

export default function StreamConfiguration({ streamId = "stream-001", onSave }: StreamConfigurationProps) {
  const [streamName, setStreamName] = useState("Main Event Camera");
  const [inputProtocol, setInputProtocol] = useState("srt");
  const [outputProtocol, setOutputProtocol] = useState("hls");
  const [audioEnabled, setAudioEnabled] = useState(true);

  const handleSave = () => {
    const config = { streamName, inputProtocol, outputProtocol, audioEnabled };
    onSave?.(config);
    console.log("Stream config saved:", config);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Stream Configuration</h2>
          <p className="text-muted-foreground mt-1 font-mono text-sm">ID: {streamId}</p>
        </div>
        <Button onClick={handleSave} data-testid="button-save-config">
          Save Configuration
        </Button>
      </div>

      <Tabs defaultValue="input" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="input" data-testid="tab-input">Input Settings</TabsTrigger>
          <TabsTrigger value="output" data-testid="tab-output">Output Settings</TabsTrigger>
          <TabsTrigger value="permissions" data-testid="tab-permissions">Permissions</TabsTrigger>
        </TabsList>

        <TabsContent value="input" className="space-y-4 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Stream Input Configuration</CardTitle>
              <CardDescription>Configure how video is received</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="stream-name">Stream Name</Label>
                <Input
                  id="stream-name"
                  value={streamName}
                  onChange={(e) => setStreamName(e.target.value)}
                  placeholder="Enter stream name"
                  data-testid="input-stream-name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="input-protocol">Input Protocol</Label>
                <Select value={inputProtocol} onValueChange={setInputProtocol}>
                  <SelectTrigger id="input-protocol" data-testid="select-input-protocol">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="srt">SRT (Secure Reliable Transport)</SelectItem>
                    <SelectItem value="rtmp">RTMP (Real-Time Messaging Protocol)</SelectItem>
                    <SelectItem value="webrtc">WebRTC</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="bg-muted p-4 rounded-lg space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-normal">Stream URL</Label>
                  <Button size="sm" variant="ghost" onClick={() => console.log("Copy URL")}>
                    <Copy className="w-3 h-3 mr-1" />
                    Copy
                  </Button>
                </div>
                <code className="text-xs font-mono block bg-background p-2 rounded">
                  srt://ingest.ligstream.com:9000?streamid={streamId}
                </code>
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Audio Input</Label>
                  <p className="text-sm text-muted-foreground">Enable audio for this stream</p>
                </div>
                <Switch
                  checked={audioEnabled}
                  onCheckedChange={setAudioEnabled}
                  data-testid="switch-audio"
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="output" className="space-y-4 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Stream Output Configuration</CardTitle>
              <CardDescription>Configure how video is distributed</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="output-protocol">Output Protocol</Label>
                <Select value={outputProtocol} onValueChange={setOutputProtocol}>
                  <SelectTrigger id="output-protocol" data-testid="select-output-protocol">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="hls">HLS (HTTP Live Streaming)</SelectItem>
                    <SelectItem value="dash">DASH (Dynamic Adaptive Streaming)</SelectItem>
                    <SelectItem value="webrtc">WebRTC</SelectItem>
                    <SelectItem value="srt">SRT Output</SelectItem>
                    <SelectItem value="rtmp">RTMP Output</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label>Output Destinations</Label>
                  <Button size="sm" variant="outline" onClick={() => console.log("Add destination")}>
                    <Plus className="w-3 h-3 mr-1" />
                    Add
                  </Button>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">Primary CDN</p>
                      <p className="text-xs text-muted-foreground font-mono truncate">
                        https://cdn.ligstream.com/{streamId}/playlist.m3u8
                      </p>
                    </div>
                    <Button size="icon" variant="ghost" className="flex-shrink-0">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="permissions" className="space-y-4 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Access Permissions</CardTitle>
              <CardDescription>Control who can view this stream</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label>Allowed Tenants</Label>
                  <Button size="sm" variant="outline" onClick={() => console.log("Add tenant")}>
                    <Plus className="w-3 h-3 mr-1" />
                    Add Tenant
                  </Button>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
                    <div className="flex-1">
                      <p className="text-sm font-medium">Acme Corporation</p>
                      <p className="text-xs text-muted-foreground">acme.ligstream.com</p>
                    </div>
                    <Button size="icon" variant="ghost">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>

                  <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
                    <div className="flex-1">
                      <p className="text-sm font-medium">TechStart Inc</p>
                      <p className="text-xs text-muted-foreground">techstart.ligstream.com</p>
                    </div>
                    <Button size="icon" variant="ghost">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
