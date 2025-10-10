import { useLocation } from "wouter";
import MFAVerification from "@/components/MFAVerification";

export default function MFAVerify() {
  const [, setLocation] = useLocation();

  const handleVerify = (code: string) => {
    console.log("MFA verified with code:", code);
    setLocation("/dashboard");
  };

  const handleBackupCode = (code: string) => {
    console.log("MFA verified with backup code:", code);
    setLocation("/dashboard");
  };

  const handleCancel = () => {
    setLocation("/");
  };

  return (
    <MFAVerification
      onVerify={handleVerify}
      onUseBackupCode={handleBackupCode}
      onCancel={handleCancel}
      username="user@example.com"
    />
  );
}
