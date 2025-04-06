
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { CalendarIcon, Plus, X, ChevronLeft } from "lucide-react";

interface Patient {
  id: string;
  first_name: string;
  last_name: string;
}

interface Doctor {
  id: string;
  name: string;
  specialization: string;
}

interface Medication {
  id: string;
  name: string;
  dosage: string | null;
}

// Schema for prescription form
const prescriptionFormSchema = z.object({
  patient_id: z.string().min(1, "Patient is required"),
  doctor_id: z.string().min(1, "Doctor is required"),
  prescription_date: z.date({
    required_error: "Prescription date is required",
  }),
  diagnosis: z.string().optional(),
  notes: z.string().optional(),
  status: z.string().default("active"),
});

// Schema for medication item in prescription
const medicationItemSchema = z.object({
  medication_id: z.string().optional(),
  medication_name: z.string().min(1, "Medication name is required"),
  dosage: z.string().min(1, "Dosage is required"),
  frequency: z.string().min(1, "Frequency is required"),
  duration: z.string().optional(),
  quantity: z.coerce.number().int().min(1, "Quantity must be at least 1"),
  instructions: z.string().optional(),
});

type PrescriptionFormValues = z.infer<typeof prescriptionFormSchema>;
type MedicationItemValues = z.infer<typeof medicationItemSchema>;

interface PrescriptionFormProps {
  onCancel: () => void;
  onSuccess: () => void;
  prescription?: any; // Optional existing prescription to edit
}

export function PrescriptionForm({ onCancel, onSuccess, prescription }: PrescriptionFormProps) {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [medications, setMedications] = useState<Medication[]>([]);
  const [medicationItems, setMedicationItems] = useState<MedicationItemValues[]>([]);
  const [currentMedicationItem, setCurrentMedicationItem] = useState<MedicationItemValues>({
    medication_id: undefined,
    medication_name: "",
    dosage: "",
    frequency: "",
    duration: "",
    quantity: 1,
    instructions: "",
  });
  const [isAddingMedication, setIsAddingMedication] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(true);
  
  const { toast } = useToast();

  // Initialize form with default values
  const form = useForm<PrescriptionFormValues>({
    resolver: zodResolver(prescriptionFormSchema),
    defaultValues: {
      patient_id: prescription?.patient_id || "",
      doctor_id: prescription?.doctor_id || "",
      prescription_date: prescription?.prescription_date ? new Date(prescription.prescription_date) : new Date(),
      diagnosis: prescription?.diagnosis || "",
      notes: prescription?.notes || "",
      status: prescription?.status || "active",
    },
  });

  useEffect(() => {
    const fetchFormData = async () => {
      setIsLoadingData(true);
      try {
        // Fetch patients
        const { data: patientsData, error: patientsError } = await supabase
          .from('patients')
          .select('id, first_name, last_name')
          .order('last_name');
        
        if (patientsError) throw patientsError;
        setPatients(patientsData || []);
        
        // Fetch doctors
        const { data: doctorsData, error: doctorsError } = await supabase
          .from('doctors')
          .select('id, name, specialization')
          .order('name');
        
        if (doctorsError) throw doctorsError;
        setDoctors(doctorsData || []);
        
        // Fetch medications
        const { data: medicationsData, error: medicationsError } = await supabase
          .from('medications')
          .select('id, name, dosage')
          .order('name');
        
        if (medicationsError) throw medicationsError;
        setMedications(medicationsData || []);
        
        // If editing, fetch prescription items
        if (prescription?.id) {
          const { data: itemsData, error: itemsError } = await supabase
            .from('prescription_items')
            .select('*')
            .eq('prescription_id', prescription.id);
          
          if (itemsError) throw itemsError;
          setMedicationItems(itemsData || []);
        }
      } catch (error) {
        console.error("Error loading form data:", error);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to load necessary data. Please try again."
        });
      } finally {
        setIsLoadingData(false);
      }
    };
    
    fetchFormData();
  }, []);

  const handleAddMedicationItem = () => {
    const medicationItemForm = zodResolver(medicationItemSchema);
    try {
      // If medication_id is selected, populate name from selected medication
      if (currentMedicationItem.medication_id) {
        const selectedMedication = medications.find(med => med.id === currentMedicationItem.medication_id);
        if (selectedMedication) {
          currentMedicationItem.medication_name = selectedMedication.name;
          
          // If the medication has a standard dosage, use it as default
          if (selectedMedication.dosage && !currentMedicationItem.dosage) {
            currentMedicationItem.dosage = selectedMedication.dosage;
          }
        }
      }
      
      // Validate the item
      const result = medicationItemSchema.safeParse(currentMedicationItem);
      if (!result.success) {
        const errors = result.error.format();
        let errorMessage = "Please check the medication details:";
        
        if (errors.medication_name?._errors) {
          errorMessage += " Medication name is required.";
        }
        if (errors.dosage?._errors) {
          errorMessage += " Dosage is required.";
        }
        if (errors.frequency?._errors) {
          errorMessage += " Frequency is required.";
        }
        if (errors.quantity?._errors) {
          errorMessage += " Valid quantity is required.";
        }
        
        toast({
          variant: "destructive",
          title: "Invalid Medication",
          description: errorMessage
        });
        return;
      }
      
      // Add to medication items list
      setMedicationItems([...medicationItems, currentMedicationItem]);
      
      // Reset current item
      setCurrentMedicationItem({
        medication_id: undefined,
        medication_name: "",
        dosage: "",
        frequency: "",
        duration: "",
        quantity: 1,
        instructions: "",
      });
      
      setIsAddingMedication(false);
    } catch (error) {
      console.error("Error adding medication item:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to add medication. Please check the details and try again."
      });
    }
  };

  const removeMedicationItem = (index: number) => {
    const updatedItems = [...medicationItems];
    updatedItems.splice(index, 1);
    setMedicationItems(updatedItems);
  };

  const onSubmit = async (data: PrescriptionFormValues) => {
    if (medicationItems.length === 0) {
      toast({
        variant: "destructive",
        title: "No Medications",
        description: "Please add at least one medication to the prescription."
      });
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      let prescriptionId: string;
      
      if (prescription?.id) {
        // Update existing prescription
        const { error } = await supabase
          .from('prescriptions')
          .update(data)
          .eq('id', prescription.id);
        
        if (error) throw error;
        prescriptionId = prescription.id;
        
        // Delete existing items to replace with new ones
        const { error: deleteError } = await supabase
          .from('prescription_items')
          .delete()
          .eq('prescription_id', prescription.id);
        
        if (deleteError) throw deleteError;
      } else {
        // Create new prescription
        const { data: newPrescription, error } = await supabase
          .from('prescriptions')
          .insert([data])
          .select();
        
        if (error) throw error;
        if (!newPrescription || newPrescription.length === 0) {
          throw new Error("Failed to create prescription");
        }
        
        prescriptionId = newPrescription[0].id;
      }
      
      // Add all medication items
      const prescriptionItems = medicationItems.map(item => ({
        ...item,
        prescription_id: prescriptionId
      }));
      
      const { error: itemsError } = await supabase
        .from('prescription_items')
        .insert(prescriptionItems);
      
      if (itemsError) throw itemsError;
      
      toast({
        title: prescription ? "Prescription Updated" : "Prescription Created",
        description: `Prescription has been ${prescription ? "updated" : "created"} successfully.`
      });
      
      onSuccess();
    } catch (error) {
      console.error("Error saving prescription:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: `Failed to ${prescription ? "update" : "create"} prescription. Please try again.`
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="mb-6">
      <CardHeader>
        <div className="flex items-center">
          <Button 
            variant="ghost" 
            className="mr-2 p-0 h-8 w-8" 
            onClick={onCancel}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <CardTitle>{prescription ? "Edit Prescription" : "New Prescription"}</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        {isLoadingData ? (
          <div className="flex justify-center items-center py-10">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : (
          <div className="space-y-6">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="patient_id"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Patient</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select patient" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {patients.map((patient) => (
                              <SelectItem key={patient.id} value={patient.id}>
                                {patient.first_name} {patient.last_name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="doctor_id"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Doctor</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select doctor" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {doctors.map((doctor) => (
                              <SelectItem key={doctor.id} value={doctor.id}>
                                {doctor.name} ({doctor.specialization})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="prescription_date"
                    render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel>Prescription Date</FormLabel>
                        <Popover>
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant={"outline"}
                                className={cn(
                                  "w-full pl-3 text-left font-normal",
                                  !field.value && "text-muted-foreground"
                                )}
                              >
                                {field.value ? (
                                  format(field.value, "PPP")
                                ) : (
                                  <span>Pick a date</span>
                                )}
                                <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                              mode="single"
                              selected={field.value}
                              onSelect={field.onChange}
                              initialFocus
                            />
                          </PopoverContent>
                        </Popover>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="status"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Status</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select status" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="active">Active</SelectItem>
                            <SelectItem value="completed">Completed</SelectItem>
                            <SelectItem value="cancelled">Cancelled</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="diagnosis"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Diagnosis</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Enter diagnosis details..." 
                          className="min-h-[80px]" 
                          {...field} 
                          value={field.value || ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-medium">Medications</h3>
                    <Button 
                      type="button" 
                      onClick={() => setIsAddingMedication(true)}
                      disabled={isAddingMedication}
                    >
                      <Plus className="mr-2 h-4 w-4" /> Add Medication
                    </Button>
                  </div>

                  {isAddingMedication ? (
                    <Card className="p-4 border border-dashed">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div>
                          <FormLabel>Medication</FormLabel>
                          <Select 
                            onValueChange={(value) => setCurrentMedicationItem({
                              ...currentMedicationItem,
                              medication_id: value
                            })}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select medication" />
                            </SelectTrigger>
                            <SelectContent>
                              {medications.map((medication) => (
                                <SelectItem key={medication.id} value={medication.id}>
                                  {medication.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div>
                          <FormLabel>Medicine Name (Manual entry if needed)</FormLabel>
                          <Input 
                            placeholder="Medicine name" 
                            value={currentMedicationItem.medication_name}
                            onChange={(e) => setCurrentMedicationItem({
                              ...currentMedicationItem,
                              medication_name: e.target.value
                            })}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                        <div>
                          <FormLabel>Dosage</FormLabel>
                          <Input 
                            placeholder="e.g., 500mg" 
                            value={currentMedicationItem.dosage}
                            onChange={(e) => setCurrentMedicationItem({
                              ...currentMedicationItem,
                              dosage: e.target.value
                            })}
                          />
                        </div>

                        <div>
                          <FormLabel>Frequency</FormLabel>
                          <Input 
                            placeholder="e.g., Twice daily" 
                            value={currentMedicationItem.frequency}
                            onChange={(e) => setCurrentMedicationItem({
                              ...currentMedicationItem,
                              frequency: e.target.value
                            })}
                          />
                        </div>

                        <div>
                          <FormLabel>Duration</FormLabel>
                          <Input 
                            placeholder="e.g., 7 days" 
                            value={currentMedicationItem.duration || ""}
                            onChange={(e) => setCurrentMedicationItem({
                              ...currentMedicationItem,
                              duration: e.target.value
                            })}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div>
                          <FormLabel>Quantity</FormLabel>
                          <Input 
                            type="number"
                            min="1"
                            placeholder="Quantity" 
                            value={currentMedicationItem.quantity}
                            onChange={(e) => setCurrentMedicationItem({
                              ...currentMedicationItem,
                              quantity: parseInt(e.target.value) || 1
                            })}
                          />
                        </div>

                        <div>
                          <FormLabel>Instructions</FormLabel>
                          <Input 
                            placeholder="e.g., Take after meals" 
                            value={currentMedicationItem.instructions || ""}
                            onChange={(e) => setCurrentMedicationItem({
                              ...currentMedicationItem,
                              instructions: e.target.value
                            })}
                          />
                        </div>
                      </div>

                      <div className="flex justify-end space-x-2">
                        <Button 
                          variant="outline" 
                          type="button" 
                          onClick={() => setIsAddingMedication(false)}
                        >
                          Cancel
                        </Button>
                        <Button type="button" onClick={handleAddMedicationItem}>
                          Add to Prescription
                        </Button>
                      </div>
                    </Card>
                  ) : null}

                  {medicationItems.length > 0 ? (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Medication</TableHead>
                          <TableHead>Dosage</TableHead>
                          <TableHead>Frequency</TableHead>
                          <TableHead>Duration</TableHead>
                          <TableHead>Qty</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {medicationItems.map((item, index) => (
                          <TableRow key={index}>
                            <TableCell className="font-medium">{item.medication_name}</TableCell>
                            <TableCell>{item.dosage}</TableCell>
                            <TableCell>{item.frequency}</TableCell>
                            <TableCell>{item.duration || "As needed"}</TableCell>
                            <TableCell>{item.quantity}</TableCell>
                            <TableCell className="text-right">
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                onClick={() => removeMedicationItem(index)}
                                className="h-8 w-8 p-0 text-destructive"
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  ) : (
                    <p className="text-center text-muted-foreground py-4">
                      No medications added yet. Add medications to the prescription.
                    </p>
                  )}
                </div>

                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Additional Notes</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Any additional instructions or notes..." 
                          className="min-h-[80px]" 
                          {...field} 
                          value={field.value || ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex justify-end space-x-4 pt-4">
                  <Button type="button" variant="outline" onClick={onCancel}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Saving..." : prescription ? "Update Prescription" : "Create Prescription"}
                  </Button>
                </div>
              </form>
            </Form>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
