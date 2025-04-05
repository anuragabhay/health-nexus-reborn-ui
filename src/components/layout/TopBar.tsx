
import { BellIcon, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "./ThemeToggle";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";

export function TopBar() {
  return (
    <div className="flex items-center justify-between p-4 border-b">
      <div className="flex-1 md:max-w-sm">
        <div className="relative">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search..." className="pl-8" />
        </div>
      </div>
      
      <div className="flex items-center space-x-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon" className="rounded-full relative">
              <BellIcon className="h-5 w-5" />
              <Badge className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs">
                3
              </Badge>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80">
            <DropdownMenuLabel>Notifications</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="flex flex-col items-start p-0">
              <div className="p-3 w-full">
                <div className="font-medium">New patient registration</div>
                <div className="text-sm text-muted-foreground">John Doe has registered as a new patient</div>
                <div className="text-xs text-muted-foreground mt-1">2 minutes ago</div>
              </div>
            </DropdownMenuItem>
            <DropdownMenuItem className="flex flex-col items-start p-0">
              <div className="p-3 w-full bg-muted">
                <div className="font-medium">Appointment reminder</div>
                <div className="text-sm text-muted-foreground">You have 3 appointments scheduled for today</div>
                <div className="text-xs text-muted-foreground mt-1">1 hour ago</div>
              </div>
            </DropdownMenuItem>
            <DropdownMenuItem className="flex flex-col items-start p-0">
              <div className="p-3 w-full">
                <div className="font-medium">System update</div>
                <div className="text-sm text-muted-foreground">System will undergo maintenance at 2:00 AM</div>
                <div className="text-xs text-muted-foreground mt-1">5 hours ago</div>
              </div>
            </DropdownMenuItem>
            <DropdownMenuItem className="justify-center font-medium text-primary">
              View all notifications
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <ThemeToggle />
      </div>
    </div>
  );
}
