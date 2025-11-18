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
    <Alert className="rounded-none bg-gradient-to-r from-violet-100 via-purple-100 to-fuchsia-100 dark:from-violet-900/40 dark:via-purple-900/40 dark:to-fuchsia-900/40 border-violet-300/50 dark:border-violet-700/50 shadow-sm">
      <AlertDescription className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-violet-900 dark:text-violet-100">
          <UserCheck className="h-4 w-4 text-violet-600 dark:text-violet-400" />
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
          className="ml-4 border-violet-300/60 dark:border-violet-600/60 text-violet-900 dark:text-violet-100 bg-white/50 dark:bg-violet-950/30 hover:bg-violet-200/60 dark:hover:bg-violet-800/60 backdrop-blur-sm transition-all"
        >
          <X className="w-3 h-3 mr-2" />
          Stop Impersonation
        </Button>
      </AlertDescription>
    </Alert>
  );
}
