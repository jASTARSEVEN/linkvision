import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch"; 
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { Shield, ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert"; 
import { api } from "@/lib/api";
import QRCode from "qrcode";

export default function UserSettings() {
  const [mfaEnabled, setMfaEnabled] = useState(false);
  
  useEffect(() => {
    const getQRcodeDatta = async () => {
      const tokens = await api.getQRcodeDatta();
      QRCode.toDataURL(tokens.otpauth_url).then(setOtpauth);
      // Store secret for potential future use (e.g., displaying in UI)
      setSecret(tokens.secret);
    }
    getQRcodeDatta();
  }, []);

  useEffect(() => {
    const getUserMfaStatus = async () => {
      try {
        const user = await api.getCurrentUser();
        setMfaEnabled(user.mfa_enabled);
      } catch (error) {
        console.error("Failed to get user MFA status:", error);
      }
    }
    getUserMfaStatus();
  }, []);
  const [showMfaSetup, setShowMfaSetup] = useState(false);
  const [verificationCode, setVerificationCode] = useState(""); 
  const [otpauth, setOtpauth] = useState<string | null>(null);
  const [_secret, setSecret] = useState<string | null>(null); // Store secret for potential future use

  const handleMfaToggle = async (checked: boolean) => {
    console.log("####MFA@@@ toggle", checked);
    if (checked) {
      setShowMfaSetup(true);
    } else {
      try {
        // Disable MFA by updating the user's mfa_enabled field
        if(mfaEnabled) {
          await api.disableMFARequest();
        }  
        // await api.updateCurrentUser({ mfa_enabled: false });
        setMfaEnabled(false);
        setShowMfaSetup(false);
      } catch (error) {
        console.error("Failed to disable MFA:", error);
        alert("Failed to disable MFA. Please try again.");
      }
    }
  };

  const handleMfaVerify = async (code: string) => {
    try {
      const response = await api.verifyMFA(code);
      console.log("MFA verified:", response);
      
      if (response && response.recovery_codes) {
        // Store recovery codes for later display
        console.log("Recovery codes:", response.recovery_codes);
        // TODO: Show recovery codes to user in a modal or alert
      }
      
      setMfaEnabled(true);
      setShowMfaSetup(false);
      setVerificationCode("");
    } catch (error) {
      console.error("MFA verification failed:", error);
      // TODO: Show error message to user
      alert("MFA verification failed. Please try again.");
    }
  };

  // const mockBackupCodes = [
  //   "ABCD-1234-EFGH",
  //   "IJKL-5678-MNOP",
  //   "QRST-9012-UVWX",
  //   "YZAB-3456-CDEF",
  //   "GHIJ-7890-KLMN",
  //   "OPQR-1234-STUV",
  // ];

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => window.history.back()}
          className="h-9 w-9"
          data-testid="button-back"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h2 className="text-2xl font-bold">Account Settings</h2>
          <p className="text-muted-foreground mt-1">Manage your account preferences and security</p>
        </div>
      </div>
 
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
            <Tooltip>
              <TooltipTrigger asChild>
                <Switch
                  checked={mfaEnabled || showMfaSetup}
                  onCheckedChange={handleMfaToggle}
                  data-testid="switch-mfa-toggle"
                  className="data-[state=checked]:bg-gradient-to-r data-[state=checked]:from-emerald-500 data-[state=checked]:via-green-500 data-[state=checked]:to-teal-500 data-[state=checked]:shadow-lg data-[state=checked]:shadow-emerald-500/50 dark:data-[state=checked]:from-emerald-400 dark:data-[state=checked]:via-green-400 dark:data-[state=checked]:to-teal-400 dark:data-[state=checked]:shadow-emerald-400/60 data-[state=unchecked]:bg-gradient-to-r data-[state=unchecked]:from-gray-400 data-[state=unchecked]:to-gray-500 dark:data-[state=unchecked]:from-gray-600 dark:data-[state=unchecked]:to-gray-700 hover:scale-105 transition-all duration-300"
                />
              </TooltipTrigger>
              <TooltipContent>
                <p>Set or Reset </p>
              </TooltipContent>
            </Tooltip>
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
                    {otpauth && <img src={otpauth} alt="QR Code" />}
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
                      onClick={() => handleMfaVerify(verificationCode)} 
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

          {/* {mfaEnabled && (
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
          )}  */}
        </CardContent>
      </Card> 
    </div>
  );
}
