
import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format, isEqual, isToday, parseISO } from 'date-fns';
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from "@/components/ui/table";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal, CheckCircle, XCircle, AlertCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

type Patient = {
  id: string;
  first_name: string;
  last_name: string;
  contact_number?: string;
};

type Appointment = {
  id: string;
  appointment_date: string;
  appointment_type: string;
  doctor_name: string;
  status: string;
  patient_id: string;
  notes?: string;
  patient?: Patient;
};

type AppointmentsListProps = {
  selectedDate?: Date;
  searchQuery?: string;
  limitCount?: number;
};

const updateAppointmentStatus = async (id: string, status: string) => {
  const { data, error } = await supabase
    .from('appointments')
    .update({ status })
    .eq('id', id)
    .select();
    
  if (error) throw error;
  return data;
};

export function AppointmentsList({ selectedDate, searchQuery = '', limitCount }: AppointmentsListProps) {
  const queryClient = useQueryClient();
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  
  // Fetch appointments based on selected date or today
  const fetchAppointments = async (): Promise<Appointment[]> => {
    // Define the date range for the query
    let startDate, endDate;
    
    if (selectedDate) {
      startDate = new Date(selectedDate);
      startDate.setHours(0, 0, 0, 0);
      
      endDate = new Date(selectedDate);
      endDate.setHours(23, 59, 59, 999);
    } else {
      // Default to today
      startDate = new Date();
      startDate.setHours(0, 0, 0, 0);
      
      endDate = new Date();
      endDate.setHours(23, 59, 59, 999);
    }
    
    try {
      // First, fetch appointments for the selected date
      let query = supabase
        .from('appointments')
        .select(`
          id,
          appointment_date,
          appointment_type,
          doctor_name,
          status,
          patient_id,
          notes
        `)
        .gte('appointment_date', startDate.toISOString())
        .lt('appointment_date', endDate.toISOString())
        .order('appointment_date', { ascending: true });
      
      // Apply limit if provided
      if (limitCount) {
        query = query.limit(limitCount);
      }
      
      const { data: appointmentsData, error: appointmentsError } = await query;
      
      if (appointmentsError) throw appointmentsError;
      
      if (!appointmentsData || appointmentsData.length === 0) {
        return [] as Appointment[];
      }
      
      // If we successfully got appointments, fetch the related patient data
      const patientIds = appointmentsData.map(appointment => appointment.patient_id);
      
      const { data: patientsData, error: patientsError } = await supabase
        .from('patients')
        .select('id, first_name, last_name, contact_number')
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
      
      // Apply search filter if provided
      if (searchQuery) {
        const lowerCaseQuery = searchQuery.toLowerCase();
        return appointmentsWithPatients.filter(appointment => {
          const patientName = getPatientName(appointment).toLowerCase();
          const doctorName = (appointment.doctor_name || '').toLowerCase();
          const type = (appointment.appointment_type || '').toLowerCase();
          
          return patientName.includes(lowerCaseQuery) || 
                 doctorName.includes(lowerCaseQuery) || 
                 type.includes(lowerCaseQuery);
        });
      }
      
      return appointmentsWithPatients as Appointment[];
    } catch (error) {
      console.error('Error fetching appointments:', error);
      throw error;
    }
  };

  // Use react-query to fetch and cache appointments
  const { data: appointments, isLoading, error } = useQuery({
    queryKey: ['appointments', selectedDate ? selectedDate.toISOString() : 'today', searchQuery, limitCount],
    queryFn: fetchAppointments,
    refetchInterval: 60000, // Refetch every minute
  });
  
  // Mutations for appointment operations
  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => 
      updateAppointmentStatus(id, status),
    onSuccess: () => {
      toast.success("Appointment status updated");
      queryClient.invalidateQueries({ queryKey: ['appointments'] });
      queryClient.invalidateQueries({ queryKey: ['todayAppointments'] });
    },
    onError: (error) => {
      console.error('Error updating appointment status:', error);
      toast.error("Failed to update appointment status");
    }
  });
  
  const deleteAppointmentMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('appointments')
        .delete()
        .eq('id', id);
        
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Appointment deleted successfully");
      setIsDeleteDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ['appointments'] });
      queryClient.invalidateQueries({ queryKey: ['todayAppointments'] });
    },
    onError: (error) => {
      console.error('Error deleting appointment:', error);
      toast.error("Failed to delete appointment");
    }
  });
  
  // Handle appointment status updates
  const handleStatusChange = (id: string, status: string) => {
    updateStatusMutation.mutate({ id, status });
  };
  
  // Handle delete appointment
  const handleDeleteClick = (appointment: Appointment) => {
    setSelectedAppointment(appointment);
    setIsDeleteDialogOpen(true);
  };
  
  const confirmDelete = () => {
    if (selectedAppointment) {
      deleteAppointmentMutation.mutate(selectedAppointment.id);
    }
  };

  // Setup realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel('appointments-changes')
      .on('postgres_changes', 
        { 
          event: '*', 
          schema: 'public', 
          table: 'appointments' 
        }, 
        async () => {
          // Refetch data on any change
          queryClient.invalidateQueries({ queryKey: ['appointments'] });
          queryClient.invalidateQueries({ queryKey: ['todayAppointments'] });
        }
      )
      .subscribe();
      
    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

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

  if (!appointments || appointments.length === 0) {
    return (
      <Card className="p-4">
        <p className="text-center text-muted-foreground">
          {selectedDate && !isToday(selectedDate)
            ? `No appointments scheduled for ${format(selectedDate, 'MMMM d, yyyy')}`
            : "No appointments scheduled for today"}
        </p>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Time</TableHead>
              <TableHead>Patient</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Doctor</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {appointments.map((appointment) => (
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
                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" className="h-8 w-8 p-0">
                        <span className="sr-only">Open menu</span>
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem 
                        onClick={() => handleStatusChange(appointment.id, 'completed')}
                        className="flex items-center"
                      >
                        <CheckCircle className="mr-2 h-4 w-4 text-green-500" />
                        Mark as Completed
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={() => handleStatusChange(appointment.id, 'no-show')}
                        className="flex items-center"
                      >
                        <AlertCircle className="mr-2 h-4 w-4 text-amber-500" />
                        Mark as No-Show
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={() => handleStatusChange(appointment.id, 'cancelled')}
                        className="flex items-center"
                      >
                        <XCircle className="mr-2 h-4 w-4 text-red-500" />
                        Cancel Appointment
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={() => handleDeleteClick(appointment)}
                        className="text-red-600"
                      >
                        Delete Appointment
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
      
      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Confirm Deletion</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this appointment? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={confirmDelete}
              disabled={deleteAppointmentMutation.isPending}
            >
              {deleteAppointmentMutation.isPending ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
