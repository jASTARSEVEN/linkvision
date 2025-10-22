import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { UserCheck, X } from "lucide-react";

interface ImpersonationBannerProps {
  impersonatedUser: {
    id: string;
    name: string;
    email: string;
  };
  onStopImpersonation: () => void;
}

export default function ImpersonationBanner({
  impersonatedUser,
  onStopImpersonation,
}: ImpersonationBannerProps) {
  return (
    <Alert className="border-x-0 border-t-0 bg-sky-300">
      <UserCheck className="h-4 w-4 text-amber-600" />
      <AlertDescription className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="font-bold">
            Impersonating User:
          </span>
          <span className="font-bold">
            {impersonatedUser.name} ({impersonatedUser.email})
          </span>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={onStopImpersonation}
          className="ml-4"
        >
          <X className="w-3 h-3 mr-2" />
          Stop Impersonation
        </Button>
      </AlertDescription>
    </Alert>
  );
}
