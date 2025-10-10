import UserInvitation from "@/components/UserInvitation";

export default function GlobalManagerInvite() {
  const handleInvite = (email: string, role: string) => {
    console.log("Inviting user:", { email, role });
  };

  return (
    <div className="p-8">
      <UserInvitation
        tenantName="Acme Corporation"
        onInvite={handleInvite}
      />
    </div>
  );
}
