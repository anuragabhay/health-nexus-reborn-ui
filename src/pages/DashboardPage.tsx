
import { useEffect, useState } from "react";
import { CalendarClock, Users, Building2, Award } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { StatCard } from "@/components/dashboard/StatCard";
import { PatientStats } from "@/components/dashboard/PatientStats";
import { AppointmentsList } from "@/components/dashboard/AppointmentsList";
import { RecentPatients } from "@/components/dashboard/RecentPatients";
import { CurrentDay } from "@/components/dashboard/CurrentDay";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";

// Fetch dashboard stats from Supabase
const fetchDashboardStats = async () => {
  try {
    // Get patients count
    const { count: patientsCount, error: patientsError } = await supabase
      .from('patients')
      .select('*', { count: 'exact', head: true });
    
    if (patientsError) throw patientsError;
    
    // Get staff count
    const { count: staffCount, error: staffError } = await supabase
      .from('staff')
      .select('*', { count: 'exact', head: true });
    
    if (staffError) throw staffError;
    
    // Get beds count
    const { count: bedsCount, error: bedsError } = await supabase
      .from('beds')
      .select('*', { count: 'exact', head: true });
    
    if (bedsError) throw bedsError;
    
    // Get today's appointments
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const { count: appointmentsCount, error: appointmentsError } = await supabase
      .from('appointments')
      .select('*', { count: 'exact', head: true })
      .gte('appointment_date', today.toISOString())
      .lt('appointment_date', tomorrow.toISOString());
    
    if (appointmentsError) throw appointmentsError;
    
    return {
      patientsCount: patientsCount || 0,
      staffCount: staffCount || 0,
      bedsCount: bedsCount || 0,
      appointmentsCount: appointmentsCount || 0,
    };
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    throw error;
  }
};

export default function DashboardPage() {
  const { user } = useAuth();
  
  // Fetch dashboard stats using react-query
  const { data: stats, isLoading, error } = useQuery({
    queryKey: ['dashboardStats'],
    queryFn: fetchDashboardStats,
    staleTime: 300000, // 5 minutes
  });

  useEffect(() => {
    if (error) {
      toast.error("Failed to load dashboard stats");
    }
  }, [error]);
  
  return (
    <AppLayout>
      <PageHeader 
        title={`Welcome, ${user?.name || "User"}!`} 
        subtitle="Here's an overview of your hospital's performance."
      />
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard 
          title="Total Patients" 
          value={isLoading ? "Loading..." : `${stats?.patientsCount.toLocaleString() || "0"}`} 
          change={4.5}
          icon={<Users className="h-4 w-4 text-white" />}
          iconColor="bg-hms-blue"
        />
        <StatCard 
          title="Total Staff" 
          value={isLoading ? "Loading..." : `${stats?.staffCount.toLocaleString() || "0"}`} 
          change={2.3}
          icon={<Award className="h-4 w-4 text-white" />}
          iconColor="bg-hms-orange"
        />
        <StatCard 
          title="Total Rooms" 
          value={isLoading ? "Loading..." : `${stats?.bedsCount.toLocaleString() || "0"}`} 
          change={1.2}
          icon={<Building2 className="h-4 w-4 text-white" />}
          iconColor="bg-hms-purple"
        />
        <StatCard 
          title="Appointments Today" 
          value={isLoading ? "Loading..." : `${stats?.appointmentsCount.toLocaleString() || "0"}`} 
          change={6.8}
          icon={<CalendarClock className="h-4 w-4 text-white" />}
          iconColor="bg-hms-green"
        />
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-2">
          <PatientStats />
        </div>
        <div>
          <CurrentDay />
        </div>
      </div>
      
      <div className="space-y-6">
        <h2 className="text-xl font-bold">Today's Appointments</h2>
        <AppointmentsList />
        
        <h2 className="text-xl font-bold mt-8">Recent Patients</h2>
        <RecentPatients />
      </div>
    </AppLayout>
  );
}
