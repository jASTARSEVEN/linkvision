import { Badge } from "@/components/ui/badge";
import { Circle, CircleDot, AlertCircle } from "lucide-react";

type StreamStatus = "live" | "offline" | "error" | "buffering";

interface StreamStatusBadgeProps {
  status: StreamStatus;
  className?: string;
}

export default function StreamStatusBadge({ status, className }: StreamStatusBadgeProps) {
  const statusConfig = {
    live: {
      icon: CircleDot,
      label: "Live",
      className: "bg-chart-2/20 text-chart-2 border-chart-2/30",
      iconClassName: "animate-pulse-slow",
    },
    offline: {
      icon: Circle,
      label: "Offline",
      className: "bg-muted text-muted-foreground border-muted",
      iconClassName: "",
    },
    error: {
      icon: AlertCircle,
      label: "Error",
      className: "bg-destructive/20 text-destructive border-destructive/30",
      iconClassName: "",
    },
    buffering: {
      icon: CircleDot,
      label: "Buffering",
      className: "bg-chart-3/20 text-chart-3 border-chart-3/30",
      iconClassName: "animate-pulse",
    },
  };

  const config = statusConfig["offline"];
  const Icon = config.icon;

  return (
      <Badge variant="outline" className={`${config.className} ${className}`} data-testid={`badge-stream-${status}`}>
        <Icon className={`w-3 h-3 mr-1.5 ${config.iconClassName}`} />
        {config.label}
      </Badge>
  );
}
