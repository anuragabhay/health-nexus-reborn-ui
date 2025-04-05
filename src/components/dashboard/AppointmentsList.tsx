
import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from "@/components/ui/table";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";

type Patient = {
  id: string;
  first_name: string;
  last_name: string;
  contact_number?: string; // Changed from phone to contact_number
};

type Appointment = {
  id: string;
  appointment_date: string;
  appointment_type: string;
  doctor_name: string;
  status: string;
  patient_id: string;
  patient?: Patient;
};

const fetchTodayAppointments = async (): Promise<Appointment[]> => {
  // Get today's date range
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  
  try {
    // First, fetch appointments for today
    const { data: appointmentsData, error: appointmentsError } = await supabase
      .from('appointments')
      .select(`
        id,
        appointment_date,
        appointment_type,
        doctor_name,
        status,
        patient_id
      `)
      .gte('appointment_date', today.toISOString())
      .lt('appointment_date', tomorrow.toISOString())
      .order('appointment_date', { ascending: true })
      .limit(5);
    
    if (appointmentsError) throw appointmentsError;
    
    if (!appointmentsData || appointmentsData.length === 0) {
      return [] as Appointment[];
    }
    
    // If we successfully got appointments, fetch the related patient data
    const patientIds = appointmentsData.map(appointment => appointment.patient_id);
    
    const { data: patientsData, error: patientsError } = await supabase
      .from('patients')
      .select('id, first_name, last_name, contact_number') // Changed from 'phone' to 'contact_number'
      .in('id', patientIds);
    
    if (patientsError) {
      console.error('Error fetching patient data:', patientsError);
      // Return appointments without patient data if there's an error
      return appointmentsData.map(appointment => ({
        ...appointment,
        patient: undefined
      }));
    }
    
    // Map patient data to appointments
    const appointmentsWithPatients = appointmentsData.map(appointment => {
      const patient = patientsData?.find(p => p.id === appointment.patient_id);
      return {
        ...appointment,
        patient: patient || undefined
      };
    });
    
    return appointmentsWithPatients as Appointment[];
  } catch (error) {
    console.error('Error fetching appointments:', error);
    throw error;
  }
};

export function AppointmentsList() {
  const { data: appointments, isLoading, error } = useQuery({
    queryKey: ['todayAppointments'],
    queryFn: fetchTodayAppointments,
    refetchInterval: 60000, // Refetch every minute
  });
  
  const [realTimeAppointments, setRealTimeAppointments] = useState<Appointment[]>([]);
  
  useEffect(() => {
    if (appointments) {
      setRealTimeAppointments(appointments);
    }
  }, [appointments]);
  
  // Setup realtime subscription
  useEffect(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const channel = supabase
      .channel('appointments-changes')
      .on('postgres_changes', 
        { 
          event: '*', 
          schema: 'public', 
          table: 'appointments' 
        }, 
        async () => {
          // Refetch the data on any change
          try {
            const refreshedAppointments = await fetchTodayAppointments();
            setRealTimeAppointments(refreshedAppointments);
          } catch (error) {
            console.error('Error refreshing appointments:', error);
          }
        }
      )
      .subscribe();
      
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const getPatientName = (appointment: Appointment) => {
    if (!appointment.patient) return "Unknown Patient";
    
    // Use first_name and last_name from the patient object
    if (appointment.patient.first_name && appointment.patient.last_name) {
      return `${appointment.patient.first_name} ${appointment.patient.last_name}`;
    }
    
    return "Unknown Patient";
  };

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'scheduled':
        return 'bg-blue-500/10 text-blue-500 hover:bg-blue-500/20';
      case 'completed':
        return 'bg-green-500/10 text-green-500 hover:bg-green-500/20';
      case 'cancelled':
        return 'bg-red-500/10 text-red-500 hover:bg-red-500/20';
      case 'no-show':
        return 'bg-amber-500/10 text-amber-500 hover:bg-amber-500/20';
      default:
        return 'bg-gray-500/10 text-gray-500 hover:bg-gray-500/20';
    }
  };

  if (isLoading) {
    return (
      <Card className="p-4">
        <p className="text-center text-muted-foreground">Loading appointments...</p>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="p-4">
        <p className="text-center text-red-500">Failed to load appointments</p>
      </Card>
    );
  }

  if (!realTimeAppointments || realTimeAppointments.length === 0) {
    return (
      <Card className="p-4">
        <p className="text-center text-muted-foreground">No appointments scheduled for today</p>
      </Card>
    );
  }

  return (
    <Card>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Time</TableHead>
            <TableHead>Patient</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Doctor</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {realTimeAppointments.map((appointment) => (
            <TableRow key={appointment.id}>
              <TableCell className="font-medium">
                {appointment.appointment_date
                  ? format(new Date(appointment.appointment_date), 'h:mm a')
                  : '-'}
              </TableCell>
              <TableCell>{getPatientName(appointment)}</TableCell>
              <TableCell>{appointment.appointment_type || '-'}</TableCell>
              <TableCell>{appointment.doctor_name || '-'}</TableCell>
              <TableCell>
                <Badge variant="outline" className={getStatusColor(appointment.status)}>
                  {appointment.status || 'Unknown'}
                </Badge>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}
