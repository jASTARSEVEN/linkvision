import { useLocation } from "wouter";
import MFAVerification from "@/components/MFAVerification";
import { api } from "@/lib/api";
import { useEffect, useState } from "react";

export default function MFAVerify() {
  const [user, setUser] = useState<string | null>(null);
  useEffect(() => {
    const getUser = async () => {
      const user = await api.getCurrentUser(); 
      if(user) {
        setUser(user.email);
      }
    }
    getUser(); 
  }, []);

  const [, setLocation] = useLocation();

  const handleVerify = async (code: string) => { 
    try {
      const response = await api.confirmMFA(code);
      if(response && response.message === "Success") {
        localStorage.setItem('ligstream_access_token', sessionStorage.getItem("temp_token") || "");
        localStorage.setItem('ligstream_refresh_token', sessionStorage.getItem("temp_refresh_token") || "");
        sessionStorage.removeItem("temp_token");
        sessionStorage.removeItem("temp_refresh_token");
        console.log("MFA verified with code:", code);
        setLocation("/dashboard");
      }  
    } catch (error) {
      console.error("MFA verification failed:", error);
      alert("MFA verification failed. Please try again.");
    }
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
      username={user || undefined}
    />
  );
}
