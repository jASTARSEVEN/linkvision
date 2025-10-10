import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Shield, User, Bell, Download } from "lucide-react";
import { useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function UserSettings() {
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [showMfaSetup, setShowMfaSetup] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [streamAlerts, setStreamAlerts] = useState(true);

  const handleMfaToggle = (checked: boolean) => {
    if (checked) {
      setShowMfaSetup(true);
    } else {
      setMfaEnabled(false);
      setShowMfaSetup(false);
    }
  };

  const handleMfaVerify = () => {
    console.log("MFA verified:", verificationCode);
    setMfaEnabled(true);
    setShowMfaSetup(false);
    setVerificationCode("");
  };

  const mockBackupCodes = [
    "ABCD-1234-EFGH",
    "IJKL-5678-MNOP",
    "QRST-9012-UVWX",
    "YZAB-3456-CDEF",
    "GHIJ-7890-KLMN",
    "OPQR-1234-STUV",
  ];

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Account Settings</h2>
        <p className="text-muted-foreground mt-1">Manage your account preferences and security</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
              <User className="w-5 h-5 text-primary" />
            </div>
            <div>
              <CardTitle>Profile Information</CardTitle>
              <CardDescription>Update your personal details</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="first-name">First Name</Label>
              <Input id="first-name" defaultValue="John" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="last-name">Last Name</Label>
              <Input id="last-name" defaultValue="Doe" />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email Address</Label>
            <Input id="email" type="email" defaultValue="john.doe@example.com" />
          </div>
          <Button size="sm">Update Profile</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
              <Shield className="w-5 h-5 text-primary" />
            </div>
            <div>
              <CardTitle>Security Settings</CardTitle>
              <CardDescription>Manage your account security and authentication</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <div className="font-medium">Two-Factor Authentication</div>
              <div className="text-sm text-muted-foreground">
                Add an extra layer of security to your account
              </div>
            </div>
            <Switch
              checked={mfaEnabled || showMfaSetup}
              onCheckedChange={handleMfaToggle}
              data-testid="switch-mfa-toggle"
            />
          </div>

          {showMfaSetup && !mfaEnabled && (
            <Alert>
              <Shield className="h-4 w-4" />
              <AlertDescription className="space-y-4">
                <div>
                  <p className="font-medium mb-2">Setup Two-Factor Authentication</p>
                  <ol className="text-sm space-y-1.5 list-decimal list-inside text-muted-foreground">
                    <li>Download an authenticator app (Google Authenticator, Authy, etc.)</li>
                    <li>Scan the QR code below with your app</li>
                    <li>Enter the 6-digit code to verify</li>
                  </ol>
                </div>
                
                <div className="flex justify-center p-6 bg-white rounded-lg">
                  <div className="w-48 h-48 bg-muted flex items-center justify-center text-muted-foreground text-xs">
                    QR Code Placeholder
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="setup-code">Verification Code</Label>
                  <div className="flex gap-2">
                    <Input
                      id="setup-code"
                      type="text"
                      inputMode="numeric"
                      placeholder="000000"
                      value={verificationCode}
                      onChange={(e) => {
                        const value = e.target.value.replace(/\D/g, '').slice(0, 6);
                        setVerificationCode(value);
                      }}
                      maxLength={6}
                      className="font-mono text-center"
                      data-testid="input-mfa-setup-code"
                    />
                    <Button 
                      onClick={handleMfaVerify} 
                      disabled={verificationCode.length !== 6}
                      data-testid="button-verify-mfa-setup"
                    >
                      Verify
                    </Button>
                  </div>
                </div>
              </AlertDescription>
            </Alert>
          )}

          {mfaEnabled && (
            <Alert>
              <Shield className="h-4 w-4" />
              <AlertDescription className="space-y-4">
                <div>
                  <p className="font-medium mb-2 text-green-600">Two-Factor Authentication Enabled</p>
                  <p className="text-sm text-muted-foreground">
                    Your account is protected with 2FA. Keep your backup codes safe.
                  </p>
                </div>
                
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>Backup Recovery Codes</Label>
                    <Button size="sm" variant="outline">
                      <Download className="w-3 h-3 mr-2" />
                      Download
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                    {mockBackupCodes.map((code, idx) => (
                      <code key={idx} className="bg-muted p-2 rounded">{code}</code>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Each code can only be used once. Store them in a secure location.
                  </p>
                </div>
              </AlertDescription>
            </Alert>
          )}

          <Separator />

          <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); console.log("Update password"); }}>
            <Label htmlFor="current-password">Change Password</Label>
            <Input id="current-password" type="password" placeholder="Current password" autoComplete="current-password" />
            <Input id="new-password" type="password" placeholder="New password" autoComplete="new-password" />
            <Input id="confirm-password" type="password" placeholder="Confirm new password" autoComplete="new-password" />
            <Button size="sm" type="submit">Update Password</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
              <Bell className="w-5 h-5 text-primary" />
            </div>
            <div>
              <CardTitle>Notification Preferences</CardTitle>
              <CardDescription>Choose what updates you want to receive</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <div className="font-medium">Email Notifications</div>
              <div className="text-sm text-muted-foreground">
                Receive email updates about your streams
              </div>
            </div>
            <Switch
              checked={emailNotifications}
              onCheckedChange={setEmailNotifications}
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <div className="font-medium">Stream Status Alerts</div>
              <div className="text-sm text-muted-foreground">
                Get notified when streams go offline
              </div>
            </div>
            <Switch
              checked={streamAlerts}
              onCheckedChange={setStreamAlerts}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
