
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Calendar as CalendarIcon, Plus, Search } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { AppointmentsList } from "@/components/dashboard/AppointmentsList";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

// Define types
type Patient = {
  id: string;
  first_name: string;
  last_name: string;
  contact_number?: string;
};

type Doctor = {
  id: string;
  name: string;
  specialization?: string;
  department?: string;
};

type AppointmentFormData = {
  patient_id: string;
  doctor_name: string;
  appointment_date: Date;
  appointment_time: string;
  appointment_type: string;
  condition: string;
  notes: string;
};

export default function AppointmentsPage() {
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  
  // Initialize form data
  const [formData, setFormData] = useState<AppointmentFormData>({
    patient_id: "",
    doctor_name: "",
    appointment_date: new Date(),
    appointment_time: "",
    appointment_type: "Consultation",
    condition: "",
    notes: ""
  });
  
  const queryClient = useQueryClient();

  // Fetch patients for dropdown
  const { data: patients } = useQuery({
    queryKey: ['patients'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('patients')
        .select('id, first_name, last_name, contact_number')
        .order('first_name', { ascending: true });
        
      if (error) throw error;
      return data as Patient[];
    },
  });

  // Fetch doctors from the doctors table instead of staff
  const { data: doctors } = useQuery({
    queryKey: ['doctors'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('doctors')
        .select('id, name, specialization, department')
        .order('name', { ascending: true });
        
      if (error) {
        console.error("Error fetching doctors:", error);
        return [] as Doctor[];
      }
      return data as Doctor[];
    },
  });
  
  // Handle form input changes
  const handleChange = (field: keyof AppointmentFormData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };
  
  // Create appointment mutation
  const createAppointment = useMutation({
    mutationFn: async () => {
      // Combine date and time
      const dateTimeStr = `${format(formData.appointment_date, "yyyy-MM-dd")}T${formData.appointment_time}:00`;
      const appointmentDateTime = new Date(dateTimeStr);
      
      // Check if appointmentDateTime is valid
      if (isNaN(appointmentDateTime.getTime())) {
        throw new Error("Invalid date or time format");
      }
      
      const { data, error } = await supabase
        .from('appointments')
        .insert({
          patient_id: formData.patient_id,
          doctor_name: formData.doctor_name,
          appointment_date: appointmentDateTime.toISOString(),
          appointment_type: formData.appointment_type,
          notes: `Condition: ${formData.condition}\n${formData.notes}`
        })
        .select();
        
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast.success("Appointment scheduled successfully");
      setIsDialogOpen(false);
      // Reset form data
      setFormData({
        patient_id: "",
        doctor_name: "",
        appointment_date: new Date(),
        appointment_time: "",
        appointment_type: "Consultation",
        condition: "",
        notes: ""
      });
      // Invalidate and refetch
      queryClient.invalidateQueries({ queryKey: ['appointments'] });
      queryClient.invalidateQueries({ queryKey: ['todayAppointments'] });
    },
    onError: (error) => {
      console.error("Error creating appointment:", error);
      toast.error("Failed to schedule appointment");
    }
  });
  
  // Handle form submission
  const handleSubmit = () => {
    // Validate required fields
    if (!formData.patient_id || !formData.doctor_name || !formData.appointment_time) {
      toast.error("Please fill all required fields");
      return;
    }
    
    createAppointment.mutate();
  };

  return (
    <AppLayout>
      <PageHeader 
        title="Appointments" 
        subtitle="Manage patient appointments and schedules."
      >
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              New Appointment
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Schedule New Appointment</DialogTitle>
              <DialogDescription>
                Create a new appointment for a patient.
              </DialogDescription>
            </DialogHeader>
            
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="patientName" className="col-span-1">Patient</Label>
                <div className="col-span-3">
                  <Select 
                    value={formData.patient_id} 
                    onValueChange={(value) => handleChange("patient_id", value)}
                  >
                    <SelectTrigger id="patientName">
                      <SelectValue placeholder="Select patient" />
                    </SelectTrigger>
                    <SelectContent>
                      {patients?.map(patient => (
                        <SelectItem key={patient.id} value={patient.id}>
                          {patient.first_name} {patient.last_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="doctor" className="col-span-1">Doctor</Label>
                <div className="col-span-3">
                  <Select 
                    value={formData.doctor_name} 
                    onValueChange={(value) => handleChange("doctor_name", value)}
                  >
                    <SelectTrigger id="doctor">
                      <SelectValue placeholder="Select doctor" />
                    </SelectTrigger>
                    <SelectContent>
                      {doctors && doctors.length > 0 ? (
                        doctors.map(doctor => (
                          <SelectItem key={doctor.id} value={doctor.name}>
                            Dr. {doctor.name} {doctor.specialization ? `(${doctor.specialization})` : ''}
                          </SelectItem>
                        ))
                      ) : (
                        /* Fallback items if no doctors are found */
                        <>
                          <SelectItem value="Dr. Ryan Sylla">Dr. Ryan Sylla</SelectItem>
                          <SelectItem value="Dr. James">Dr. James</SelectItem>
                          <SelectItem value="Dr. Anderson">Dr. Anderson</SelectItem>
                          <SelectItem value="Dr. Emily Carter">Dr. Emily Carter</SelectItem>
                          <SelectItem value="Dr. Michael Patel">Dr. Michael Patel</SelectItem>
                        </>
                      )}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="date" className="col-span-1">Date</Label>
                <div className="col-span-3">
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        id="date"
                        variant={"outline"}
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !formData.appointment_date && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {formData.appointment_date ? format(formData.appointment_date, "PPP") : <span>Pick a date</span>}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent align="start" className="pointer-events-auto">
                      <Calendar
                        mode="single"
                        selected={formData.appointment_date}
                        onSelect={(date) => date && handleChange("appointment_date", date)}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
              
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="time" className="col-span-1">Time</Label>
                <div className="col-span-3">
                  <Select 
                    value={formData.appointment_time} 
                    onValueChange={(value) => handleChange("appointment_time", value)}
                  >
                    <SelectTrigger id="time">
                      <SelectValue placeholder="Select time" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="09:00">09:00 AM</SelectItem>
                      <SelectItem value="09:30">09:30 AM</SelectItem>
                      <SelectItem value="10:00">10:00 AM</SelectItem>
                      <SelectItem value="10:30">10:30 AM</SelectItem>
                      <SelectItem value="11:00">11:00 AM</SelectItem>
                      <SelectItem value="11:30">11:30 AM</SelectItem>
                      <SelectItem value="12:00">12:00 PM</SelectItem>
                      <SelectItem value="13:00">01:00 PM</SelectItem>
                      <SelectItem value="13:30">01:30 PM</SelectItem>
                      <SelectItem value="14:00">02:00 PM</SelectItem>
                      <SelectItem value="14:30">02:30 PM</SelectItem>
                      <SelectItem value="15:00">03:00 PM</SelectItem>
                      <SelectItem value="15:30">03:30 PM</SelectItem>
                      <SelectItem value="16:00">04:00 PM</SelectItem>
                      <SelectItem value="16:30">04:30 PM</SelectItem>
                      <SelectItem value="17:00">05:00 PM</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="appointmentType" className="col-span-1">Type</Label>
                <div className="col-span-3">
                  <Select 
                    value={formData.appointment_type} 
                    onValueChange={(value) => handleChange("appointment_type", value)}
                  >
                    <SelectTrigger id="appointmentType">
                      <SelectValue placeholder="Select appointment type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Consultation">Consultation</SelectItem>
                      <SelectItem value="Follow-up">Follow-up</SelectItem>
                      <SelectItem value="Check-up">Check-up</SelectItem>
                      <SelectItem value="Emergency">Emergency</SelectItem>
                      <SelectItem value="Procedure">Procedure</SelectItem>
                      <SelectItem value="Surgery">Surgery</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="condition" className="col-span-1">Condition</Label>
                <div className="col-span-3">
                  <Input 
                    id="condition" 
                    placeholder="Enter patient condition" 
                    value={formData.condition}
                    onChange={(e) => handleChange("condition", e.target.value)}
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="notes" className="col-span-1">Notes</Label>
                <div className="col-span-3">
                  <Textarea 
                    id="notes" 
                    placeholder="Additional notes about the appointment"
                    rows={3}
                    value={formData.notes}
                    onChange={(e) => handleChange("notes", e.target.value)}
                  />
                </div>
              </div>
            </div>
            
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleSubmit} disabled={createAppointment.isPending}>
                {createAppointment.isPending ? "Scheduling..." : "Schedule Appointment"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </PageHeader>
      
      <div className="mb-6 flex flex-wrap gap-4">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search appointments..."
            className="pl-8"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" className="ml-auto">
              <CalendarIcon className="mr-2 h-4 w-4" />
              {date ? format(date, "PPP") : <span>Pick a date</span>}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-auto p-0 pointer-events-auto">
            <Calendar
              mode="single"
              selected={date}
              onSelect={setDate}
              initialFocus
            />
          </PopoverContent>
        </Popover>
      </div>
      
      <AppointmentsList selectedDate={date} searchQuery={searchQuery} />
    </AppLayout>
  );
}
