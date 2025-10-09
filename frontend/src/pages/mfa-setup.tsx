import MFASetup from "@/components/MFASetup";

export default function MFASetupPage() {
  return (
    <div className="p-8">
      <MFASetup
        isEnabled={false}
        onToggle={(enabled) => console.log("MFA toggled:", enabled)}
        onVerify={(code) => console.log("MFA verified:", code)}
      />
    </div>
  );
}
