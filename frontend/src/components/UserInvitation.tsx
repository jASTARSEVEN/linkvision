import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { UserPlus, Mail, Copy, Check } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";

interface UserInvitationProps {
  tenantName: string;
  onInvite?: (email: string, role: string) => void;
}

export default function UserInvitation({ tenantName, onInvite }: UserInvitationProps) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("user");
  const [invitedUsers, setInvitedUsers] = useState<Array<{ email: string; role: string; status: string }>>([]);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const handleInvite = () => {
    if (!email) return;

    const newInvitation = {
      email,
      role,
      status: "pending",
    };

    setInvitedUsers([...invitedUsers, newInvitation]);
    onInvite?.(email, role);
    setEmail("");
    setRole("user");
  };

  const copyInviteLink = (index: number) => {
    const link = `https://ligstream.com/invite/${tenantName.toLowerCase().replace(/\s/g, '-')}/${Date.now()}`;
    navigator.clipboard.writeText(link);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
              <UserPlus className="w-5 h-5 text-primary" />
            </div>
            <div>
              <CardTitle>Invite Users</CardTitle>
              <CardDescription>Invite users to join {tenantName}</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2 space-y-2">
              <Label htmlFor="invite-email">Email Address</Label>
              <Input
                id="invite-email"
                type="email"
                placeholder="user@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="invite-role">Role</Label>
              <Select value={role} onValueChange={setRole}>
                <SelectTrigger id="invite-role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="user">User</SelectItem>
                  <SelectItem value="manager">Manager</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <Button onClick={handleInvite} disabled={!email}>
            <Mail className="w-4 h-4 mr-2" />
            Send Invitation
          </Button>
        </CardContent>
      </Card>

      {invitedUsers.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Recent Invitations</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {invitedUsers.map((invitation, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 rounded-lg border"
                >
                  <div className="flex-1">
                    <p className="font-medium text-sm">{invitation.email}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="outline" className="text-xs">
                        {invitation.role}
                      </Badge>
                      <Badge
                        variant={invitation.status === "accepted" ? "default" : "secondary"}
                        className="text-xs"
                      >
                        {invitation.status}
                      </Badge>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => copyInviteLink(index)}
                  >
                    {copiedIndex === index ? (
                      <>
                        <Check className="w-3 h-3 mr-2" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3 mr-2" />
                        Copy Link
                      </>
                    )}
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
