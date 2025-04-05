
import { CalendarClock, Users, Building2, BadgeMedical } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { StatCard } from "@/components/dashboard/StatCard";
import { PatientStats } from "@/components/dashboard/PatientStats";
import { AppointmentsList } from "@/components/dashboard/AppointmentsList";
import { RecentPatients } from "@/components/dashboard/RecentPatients";
import { CurrentDay } from "@/components/dashboard/CurrentDay";
import { useAuth } from "@/contexts/AuthContext";

export default function DashboardPage() {
  const { user } = useAuth();
  
  return (
    <AppLayout>
      <PageHeader 
        title={`Welcome, ${user?.name || "User"}!`} 
        subtitle="Here's an overview of your hospital's performance."
      />
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard 
          title="Total Patients" 
          value="2,040" 
          change={4.5}
          icon={<Users className="h-4 w-4 text-white" />}
          iconColor="bg-hms-blue"
        />
        <StatCard 
          title="Total Staff" 
          value="17,000" 
          change={2.3}
          icon={<BadgeMedical className="h-4 w-4 text-white" />}
          iconColor="bg-hms-orange"
        />
        <StatCard 
          title="Total Rooms" 
          value="4,800" 
          change={1.2}
          icon={<Building2 className="h-4 w-4 text-white" />}
          iconColor="bg-hms-purple"
        />
        <StatCard 
          title="Appointments Today" 
          value="120" 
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
