import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Shield, Smartphone } from "lucide-react";
import { useState } from "react";

interface MFASetupProps {
  isEnabled?: boolean;
  onToggle?: (enabled: boolean) => void;
  onVerify?: (code: string) => void;
}

export default function MFASetup({ isEnabled = false, onToggle, onVerify }: MFASetupProps) {
  const [mfaEnabled, setMfaEnabled] = useState(isEnabled);
  const [verificationCode, setVerificationCode] = useState("");

  const handleToggle = (checked: boolean) => {
    setMfaEnabled(checked);
    onToggle?.(checked);
    console.log("MFA toggled:", checked);
  };

  const handleVerify = () => {
    onVerify?.(verificationCode);
    console.log("MFA verification attempted:", verificationCode);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Multi-Factor Authentication</h2>
        <p className="text-muted-foreground mt-1">Add an extra layer of security to your account</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                <Shield className="w-5 h-5 text-primary" />
              </div>
              <div>
                <CardTitle>Two-Factor Authentication</CardTitle>
                <CardDescription>Protect your account with 2FA</CardDescription>
              </div>
            </div>
            <Switch
              checked={mfaEnabled}
              onCheckedChange={handleToggle}
              data-testid="switch-mfa-enable"
            />
          </div>
        </CardHeader>

        {mfaEnabled && (
          <CardContent className="space-y-4">
            <div className="bg-muted p-4 rounded-lg">
              <div className="flex items-start gap-3">
                <Smartphone className="w-5 h-5 text-muted-foreground mt-0.5" />
                <div className="flex-1">
                  <h4 className="font-medium text-sm">Setup Instructions</h4>
                  <ol className="text-sm text-muted-foreground mt-2 space-y-1.5 list-decimal list-inside">
                    <li>Download an authenticator app (Google Authenticator, Authy, etc.)</li>
                    <li>Scan the QR code below or enter the setup key manually</li>
                    <li>Enter the 6-digit verification code from your app</li>
                  </ol>
                </div>
              </div>
            </div>

            <div className="flex justify-center p-6 bg-white rounded-lg">
              <div className="w-48 h-48 bg-muted flex items-center justify-center text-muted-foreground text-xs">
                QR Code Placeholder
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="verification-code">Verification Code</Label>
              <div className="flex gap-2">
                <Input
                  id="verification-code"
                  type="text"
                  placeholder="Enter 6-digit code"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value)}
                  maxLength={6}
                  className="font-mono"
                  data-testid="input-mfa-code"
                />
                <Button onClick={handleVerify} data-testid="button-verify-mfa">
                  Verify
                </Button>
              </div>
            </div>

            <div className="bg-chart-3/10 border border-chart-3/20 p-3 rounded-lg">
              <p className="text-sm text-chart-3">
                <strong>Backup codes:</strong> Save these recovery codes in a safe place. Each code can only be used once.
              </p>
              <div className="grid grid-cols-2 gap-2 mt-3 font-mono text-xs">
                <code className="bg-background p-2 rounded">ABCD-1234</code>
                <code className="bg-background p-2 rounded">EFGH-5678</code>
                <code className="bg-background p-2 rounded">IJKL-9012</code>
                <code className="bg-background p-2 rounded">MNOP-3456</code>
              </div>
            </div>
          </CardContent>
        )}
      </Card>
    </div>
  );
}
