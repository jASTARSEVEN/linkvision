import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Shield, ArrowLeft } from "lucide-react";
import { useState } from "react";

interface MFAVerificationProps {
  onVerify?: (code: string) => void;
  onUseBackupCode?: (code: string) => void;
  onCancel?: () => void;
  username?: string;
}

export default function MFAVerification({ 
  onVerify, 
  onUseBackupCode, 
  onCancel,
  username 
}: MFAVerificationProps) {
  const [verificationCode, setVerificationCode] = useState("");
  const [backupCode, setBackupCode] = useState("");
  const [showBackupCode, setShowBackupCode] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);

  const handleVerify = async () => {
    if (!verificationCode || verificationCode.length !== 6) {
      return;
    }
    
    setIsVerifying(true);
    onVerify?.(verificationCode);
    setIsVerifying(false);
  };

  const handleBackupCode = async () => {
    if (!backupCode) {
      return;
    }
    
    setIsVerifying(true);
    onUseBackupCode?.(backupCode);
    setIsVerifying(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-primary/10 rounded-lg mb-4">
            <Shield className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-3xl font-bold">Two-Factor Authentication</h1>
          <p className="text-muted-foreground mt-2">
            {username ? `Signing in as ${username}` : 'Enter verification code'}
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>{showBackupCode ? "Use Backup Code" : "Verify Your Identity"}</CardTitle>
            <CardDescription>
              {showBackupCode 
                ? "Enter one of your backup codes to access your account"
                : "Enter the 6-digit code from your authenticator app"
              }
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {!showBackupCode ? (
              <>
                <div className="space-y-2">
                  <Label htmlFor="mfa-code">Verification Code</Label>
                  <Input
                    id="mfa-code"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    placeholder="000000"
                    value={verificationCode}
                    onChange={(e) => {
                      const value = e.target.value.replace(/\D/g, '').slice(0, 6);
                      setVerificationCode(value);
                    }}
                    maxLength={6}
                    className="text-center text-2xl tracking-widest font-mono"
                    autoComplete="one-time-code"
                    autoFocus
                    data-testid="input-mfa-verification"
                  />
                </div>

                <Button 
                  onClick={handleVerify} 
                  className="w-full" 
                  disabled={verificationCode.length !== 6 || isVerifying}
                  data-testid="button-verify-mfa"
                >
                  {isVerifying ? "Verifying..." : "Verify"}
                </Button>

                <div className="text-center">
                  <Button
                    variant="ghost"
                    onClick={() => setShowBackupCode(true)}
                    className="text-sm"
                    data-testid="button-use-backup-code"
                  >
                    Use backup code instead
                  </Button>
                </div>
              </>
            ) : (
              <>
                <div className="space-y-2">
                  <Label htmlFor="backup-code">Backup Code</Label>
                  <Input
                    id="backup-code"
                    type="text"
                    placeholder="XXXX-XXXX"
                    value={backupCode}
                    onChange={(e) => setBackupCode(e.target.value.toUpperCase())}
                    className="text-center font-mono"
                    autoComplete="off"
                    autoFocus
                    data-testid="input-backup-code"
                  />
                </div>

                <Button 
                  onClick={handleBackupCode} 
                  className="w-full" 
                  disabled={!backupCode || isVerifying}
                  data-testid="button-verify-backup-code"
                >
                  {isVerifying ? "Verifying..." : "Verify Backup Code"}
                </Button>

                <div className="text-center">
                  <Button
                    variant="ghost"
                    onClick={() => setShowBackupCode(false)}
                    className="text-sm"
                    data-testid="button-use-authenticator"
                  >
                    <ArrowLeft className="w-3 h-3 mr-1" />
                    Use authenticator code
                  </Button>
                </div>
              </>
            )}

            <div className="pt-4 border-t">
              <Button
                variant="ghost"
                onClick={onCancel}
                className="w-full"
                data-testid="button-cancel-mfa"
              >
                Cancel and return to login
              </Button>
            </div>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground mt-4">
          Having trouble? Contact your administrator for assistance.
        </p>
      </div>
    </div>
  );
}
