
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
      icon: PieChart,
      path: "/reports",
    },
  ];
  
  const utilityMenuItems = [
    {
      title: "Messages",
      icon: Mail,
      path: "/messages",
    },
    {
      title: "Settings",
      icon: Settings,
      path: "/settings",
    },
    {
      title: "Support",
      icon: LifeBuoy,
      path: "/support",
    },
  ];

  return (
    <Sidebar className="h-screen border-r">
      <SidebarHeader>
        <Link to="/dashboard" className="flex items-center gap-2">
          <div className="flex items-center justify-center rounded-md border border-primary/20 bg-primary/10 p-1">
            <Heart className="h-6 w-6 text-primary" />
          </div>
          <span className="text-xl font-semibold">Health Nexus</span>
        </Link>
      </SidebarHeader>
      
      <SidebarContent className="flex flex-col h-full">
        <SidebarGroup>
          <SidebarGroupLabel>Main</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainMenuItems.map((item) => (
                <SidebarMenuItem key={item.path}>
                  <SidebarMenuButton asChild className={location.pathname === item.path ? "bg-accent" : ""}>
                    <Link to={item.path} className="flex gap-3 items-center">
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        
        <SidebarGroup className="mt-4">
          <SidebarGroupLabel>Utilities</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {utilityMenuItems.map((item) => (
                <SidebarMenuItem key={item.path}>
                  <SidebarMenuButton asChild className={location.pathname === item.path ? "bg-accent" : ""}>
                    <Link to={item.path} className="flex gap-3 items-center">
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        
        <div className="mt-auto">
          {user && (
            <div className="px-2 py-4 border-t">
              <div className="flex items-center space-x-3">
                <Avatar className="h-8 w-8">
                  <AvatarFallback>{user.name ? user.name.substring(0, 2).toUpperCase() : "UN"}</AvatarFallback>
                </Avatar>
                <div className="space-y-0.5">
                  <div className="text-sm font-medium">{user.name || "User"}</div>
                  <div className="text-xs text-muted-foreground capitalize">{user.role || "Staff"}</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </SidebarContent>
      
      <SidebarFooter className="border-t px-3 py-2">
        <Button 
          variant="outline" 
          className="w-full justify-start text-destructive hover:text-destructive"
          onClick={logout}
        >
          <LogOut className="h-4 w-4 mr-2" />
          Logout
        </Button>
        <SidebarTrigger className="absolute bottom-4 -right-3 bg-background rounded-full border shadow-sm p-1" />
      </SidebarFooter>
    </Sidebar>
  );
}
