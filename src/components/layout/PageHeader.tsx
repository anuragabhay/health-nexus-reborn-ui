
import { ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  children?: ReactNode;
  actions?: ReactNode; // Add this prop
}

export function PageHeader({ title, subtitle, children, actions }: PageHeaderProps) {
  return (
    <div className="flex items-center justify-between mb-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold">{title}</h1>
        {subtitle && <p className="text-muted-foreground">{subtitle}</p>}
      </div>
      {/* Render either children or actions prop */}
      {(children || actions) && (
        <div className="flex items-center space-x-2">
          {children || actions}
        </div>
      )}
    </div>
  );
}
