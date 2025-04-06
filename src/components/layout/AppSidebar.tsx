import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Calendar,
  PieChart,
  Receipt,
  BadgePlus,
  Building2,
  Pill,
  Settings,
  FileText,
  LifeBuoy,
  LogOut,
  Heart,
  Mail,
  Package,
  UserRound,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarTrigger,
} from "@/components/ui/sidebar";

export function AppSidebar() {
  const location = useLocation();
  const { user, logout } = useAuth();
  
  const mainMenuItems = [
    {
      title: "Dashboard",
      icon: LayoutDashboard,
      path: "/dashboard",
    },
    {
      title: "Patients",
      icon: Users,
      path: "/patients",
    },
    {
      title: "Doctors",
      icon: UserRound,
      path: "/doctors",
    },
    {
      title: "Appointments",
      icon: Calendar,
      path: "/appointments",
    },
    {
      title: "Health Records",
      icon: Heart,
      path: "/health-records",
    },
    {
      title: "Staff",
      icon: BadgePlus,
      path: "/staff",
    },
    {
      title: "Pharmacy",
      icon: Pill,
      path: "/pharmacy",
    },
    {
      title: "Inventory",
      icon: Package,
      path: "/inventory",
    },
    {
      title: "Billing",
      icon: Receipt,
      path: "/billing",
    },
    {
      title: "Facilities",
      icon: Building2,
      path: "/facilities",
    },
    {
      title: "Reports",
      icon: FileText,
      path: "/reports",
    },
  ];

  const utilityMenuItems = [
    {
      title: "Settings",
      icon: Settings,
      path: "/settings",
    },
    {
      title: "Messages",
      icon: Mail,
      path: "/messages",
    },
    {
      title: "Help & Support",
      icon: LifeBuoy,
      path: "/support",
    },
  ];
  
  const userInitials = user?.name
    .split(' ')
    .map(name => name[0])
    .join('') || 'UN';

  return (
    <Sidebar className="border-r">
      <SidebarHeader className="px-4 py-3 border-b">
        <div className="flex items-center space-x-2">
          <div className="rounded-md bg-hms-blue p-1">
            <Heart className="h-6 w-6 text-white" />
          </div>
          <span className="font-bold text-lg">Health Nexus</span>
        </div>
      </SidebarHeader>
      <SidebarContent className="py-2 h-full flex flex-col">
        <SidebarGroup>
          <SidebarGroupLabel className="ml-4 mb-2">Main</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainMenuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton 
                    asChild
                    className={cn(
                      "flex items-center",
                      location.pathname === item.path && "bg-sidebar-accent text-sidebar-accent-foreground"
                    )}
                  >
                    <Link to={item.path} className="w-full">
                      <item.icon className="h-4 w-4 mr-2" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        
        <div className="mt-auto">
          <SidebarGroup>
            <SidebarGroupLabel className="ml-4 mb-2">Utilities</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {utilityMenuItems.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton 
                      asChild
                      className={cn(
                        "flex items-center",
                        location.pathname === item.path && "bg-sidebar-accent text-sidebar-accent-foreground"
                      )}
                    >
                      <Link to={item.path} className="w-full">
                        <item.icon className="h-4 w-4 mr-2" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
                <SidebarMenuItem>
                  <SidebarMenuButton 
                    asChild
                    className="flex items-center text-red-500 hover:text-red-600 dark:text-red-400 dark:hover:text-red-300"
                    onClick={logout}
                  >
                    <Button variant="ghost" className="w-full justify-start">
                      <LogOut className="h-4 w-4 mr-2" />
                      <span>Logout</span>
                    </Button>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </div>
      </SidebarContent>
      
      <SidebarFooter className="border-t p-4">
        <div className="flex items-center space-x-2">
          <Avatar>
            <AvatarImage src="" alt={user?.name || 'User'} />
            <AvatarFallback>{userInitials}</AvatarFallback>
          </Avatar>
          <div className="flex flex-col">
            <span className="text-sm font-medium">{user?.name}</span>
            <span className="text-xs text-muted-foreground capitalize">{user?.role || 'User'}</span>
          </div>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
