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
    <Alert className="rounded-none border-x-0 border-t-0 bg-amber-500/10 border-amber-500/20">
      <UserCheck className="h-4 w-4 text-amber-600" />
      <AlertDescription className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="font-medium text-amber-900 dark:text-amber-100">
            Impersonating User:
          </span>
          <span className="text-amber-800 dark:text-amber-200">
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
