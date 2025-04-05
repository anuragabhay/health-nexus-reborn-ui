
import { ReactNode } from "react";
import { ArrowUpIcon, ArrowDownIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: string | number;
  change?: number;
  icon?: ReactNode;
  iconColor?: string;
  className?: string;
}

export function StatCard({ title, value, change, icon, iconColor, className }: StatCardProps) {
  return (
    <div className={cn("stat-card", className)}>
      <div className="flex justify-between items-start mb-2">
        <span className="card-title">{title}</span>
        {icon && <div className={cn("p-2 rounded-md", iconColor)}>{icon}</div>}
      </div>
      <div className="card-value">{value}</div>
      {typeof change !== "undefined" && (
        <div className="card-metric">
          {change > 0 ? (
            <ArrowUpIcon className="h-3 w-3 mr-1 metric-up" />
          ) : (
            <ArrowDownIcon className="h-3 w-3 mr-1 metric-down" />
          )}
          <span className={change > 0 ? "metric-up" : "metric-down"}>
            {Math.abs(change)}% since last month
          </span>
        </div>
      )}
    </div>
  );
}
