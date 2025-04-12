
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { PlusCircle, Search, Filter, Eye, Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter 
} from "@/components/ui/dialog";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useForm } from "react-hook-form";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { format } from "date-fns";

type Prescription = {
  id: string;
  patient_id: string;
  doctor_id: string | null;
  prescription_date: string | null;
  status: string | null;
  diagnosis: string | null;
  notes: string | null;
  patient_name?: string;
  doctor_name?: string;
};

type Patient = {
  id: string;
  first_name: string;
  last_name: string;
  contact_number: string | null;
  patient_type: string;
};

type Doctor = {
  id: string;
  name: string;
};

type Medication = {
  id: string;
  name: string;
  dosage: string | null;
  description: string | null;
};

type PrescriptionItem = {
  id: string;
  prescription_id: string;
  medication_id: string | null;
  medication_name: string;
  dosage: string;
  frequency: string;
  duration: string | null;
  quantity: number;
  instructions: string | null;
};

export function PrescriptionsList() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [currentPrescription, setCurrentPrescription] = useState<Prescription | null>(null);
  const [statusFilter, setStatusFilter] = useState<string | null>(null);

  // Fetch prescriptions with patient and doctor names
  const { data: prescriptions, isLoading: prescriptionsLoading } = useQuery({
    queryKey: ["prescriptions"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("prescriptions")
        .select("*");

      if (error) {
        toast.error("Failed to fetch prescriptions");
        throw error;
      }

      // Fetch patients and doctors separately to join the data
      const { data: patients } = await supabase
        .from("patients")
        .select("id, first_name, last_name");

      const { data: doctors } = await supabase
        .from("doctors")
        .select("id, name");

      // Join the data
      return data.map((prescription: Prescription) => {
        const patient = patients?.find(p => p.id === prescription.patient_id);
        const doctor = doctors?.find(d => d.id === prescription.doctor_id);
        
        return {
          ...prescription,
          patient_name: patient ? `${patient.first_name} ${patient.last_name}` : "Unknown Patient",
          doctor_name: doctor ? doctor.name : "Unknown Doctor",
        };
      });
    },
  });

  // Fetch patients for the dropdown
  const { data: patients } = useQuery({
    queryKey: ["patients"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("patients")
        .select("id, first_name, last_name, contact_number, patient_type")
        .order("first_name");

      if (error) {
        toast.error("Failed to fetch patients");
        throw error;
      }

      return data as Patient[];
    },
  });

  // Fetch doctors for the dropdown
  const { data: doctors } = useQuery({
    queryKey: ["doctors"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("doctors")
        .select("id, name")
        .order("name");

      if (error) {
        toast.error("Failed to fetch doctors");
        throw error;
      }

      return data as Doctor[];
    },
  });

  // Fetch medications for the dropdown
  const { data: medications } = useQuery({
    queryKey: ["medications"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("medications")
        .select("id, name, dosage, description")
        .order("name");

      if (error) {
        toast.error("Failed to fetch medications");
        throw error;
      }

      return data as Medication[];
    },
  });

  // Fetch prescription items
  const { data: prescriptionItems, isLoading: itemsLoading } = useQuery({
    queryKey: ["prescription-items", currentPrescription?.id],
    queryFn: async () => {
      if (!currentPrescription?.id) return [];

      const { data, error } = await supabase
        .from("prescription_items")
        .select("*")
        .eq("prescription_id", currentPrescription.id);

      if (error) {
        toast.error("Failed to fetch prescription items");
        throw error;
      }

      return data as PrescriptionItem[];
    },
    enabled: !!currentPrescription?.id && isViewDialogOpen,
  });

  const createPrescription = useMutation({
    mutationFn: async (data: any) => {
      // First create the prescription
      const { data: prescription, error } = await supabase
        .from("prescriptions")
        .insert({
          patient_id: data.patient_id,
          doctor_id: data.doctor_id,
          diagnosis: data.diagnosis,
          notes: data.notes,
          status: "active",
          prescription_date: new Date().toISOString(),
        })
        .select();

      if (error) {
        toast.error("Failed to create prescription");
        throw error;
      }

      // Then create the prescription items
      if (data.medications && data.medications.length > 0) {
        const items = data.medications.map((med: any) => ({
          prescription_id: prescription[0].id,
          medication_name: med.name,
          medication_id: med.medication_id,
          dosage: med.dosage,
          frequency: med.frequency,
          duration: med.duration,
          quantity: parseInt(med.quantity),
          instructions: med.instructions,
        }));

        const { error: itemsError } = await supabase
          .from("prescription_items")
          .insert(items);

        if (itemsError) {
          toast.error("Failed to add medications to prescription");
          throw itemsError;
        }
      }

      return prescription[0];
    },
    onSuccess: () => {
      toast.success("Prescription created successfully");
      setIsAddDialogOpen(false);
      form.reset();
      setMedications([]);
      queryClient.invalidateQueries({ queryKey: ["prescriptions"] });
    },
    onError: (error) => {
      console.error("Error creating prescription:", error);
    },
  });

  const updatePrescription = useMutation({
    mutationFn: async (data: any) => {
      if (!currentPrescription) return null;

      const { error } = await supabase
        .from("prescriptions")
        .update({
          doctor_id: data.doctor_id,
          diagnosis: data.diagnosis,
          notes: data.notes,
          status: data.status,
        })
        .eq("id", currentPrescription.id);

      if (error) {
        toast.error("Failed to update prescription");
        throw error;
      }

      return true;
    },
    onSuccess: () => {
      toast.success("Prescription updated successfully");
      setIsEditDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ["prescriptions"] });
    },
    onError: (error) => {
      console.error("Error updating prescription:", error);
    },
  });

  const deletePrescription = useMutation({
    mutationFn: async () => {
      if (!currentPrescription) return null;

      // First delete all prescription items
      const { error: itemsError } = await supabase
        .from("prescription_items")
        .delete()
        .eq("prescription_id", currentPrescription.id);

      if (itemsError) {
        toast.error("Failed to delete prescription items");
        throw itemsError;
      }

      // Then delete the prescription
      const { error } = await supabase
        .from("prescriptions")
        .delete()
        .eq("id", currentPrescription.id);

      if (error) {
        toast.error("Failed to delete prescription");
        throw error;
      }

      return true;
    },
    onSuccess: () => {
      toast.success("Prescription deleted successfully");
      setIsDeleteDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ["prescriptions"] });
    },
    onError: (error) => {
      console.error("Error deleting prescription:", error);
    },
  });

  const form = useForm({
    defaultValues: {
      patient_id: "",
      doctor_id: "",
      diagnosis: "",
      notes: "",
    },
  });

  const editForm = useForm({
    defaultValues: {
      doctor_id: "",
      diagnosis: "",
      notes: "",
      status: "",
    },
  });

  const [medicationForm, setMedicationForm] = useState({
    medication_id: "",
    name: "",
    dosage: "",
    frequency: "",
    duration: "",
    quantity: "1",
    instructions: "",
  });

  const [medications, setMedications] = useState<any[]>([]);

  const handleAddMedication = () => {
    if (!medicationForm.name) {
      toast.error("Please enter a medication name");
      return;
    }
    
    if (!medicationForm.dosage) {
      toast.error("Please enter a dosage");
      return;
    }
    
    if (!medicationForm.frequency) {
      toast.error("Please enter a frequency");
      return;
    }

    setMedications([...medications, { ...medicationForm, id: Date.now().toString() }]);
    setMedicationForm({
      medication_id: "",
      name: "",
      dosage: "",
      frequency: "",
      duration: "",
      quantity: "1",
      instructions: "",
    });
  };

  const handleRemoveMedication = (id: string) => {
    setMedications(medications.filter(med => med.id !== id));
  };

  const handleMedicationSelected = (id: string) => {
    if (!id) return;
    
    const selected = medications?.find(med => med.id === id);
    if (selected) {
      setMedicationForm({
        ...medicationForm,
        medication_id: selected.id,
        name: selected.name,
        dosage: selected.dosage || "",
      });
    }
  };

  const onSubmit = (data: any) => {
    if (medications.length === 0) {
      toast.error("Please add at least one medication");
      return;
    }

    createPrescription.mutate({
      ...data,
      medications,
    });
  };

  const onEditSubmit = (data: any) => {
    updatePrescription.mutate(data);
  };

  const handleView = (prescription: Prescription) => {
    setCurrentPrescription(prescription);
    setIsViewDialogOpen(true);
  };

  const handleEdit = (prescription: Prescription) => {
    setCurrentPrescription(prescription);
    editForm.reset({
      doctor_id: prescription.doctor_id || "",
      diagnosis: prescription.diagnosis || "",
      notes: prescription.notes || "",
      status: prescription.status || "active",
    });
    setIsEditDialogOpen(true);
  };

  const handleDelete = (prescription: Prescription) => {
    setCurrentPrescription(prescription);
    setIsDeleteDialogOpen(true);
  };

  const filteredPrescriptions = prescriptions?.filter(prescription => {
    const nameMatch = prescription.patient_name?.toLowerCase().includes(searchTerm.toLowerCase());
    const doctorMatch = prescription.doctor_name?.toLowerCase().includes(searchTerm.toLowerCase());
    const statusMatch = !statusFilter || prescription.status === statusFilter;
    
    return (nameMatch || doctorMatch) && statusMatch;
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="relative w-64">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search prescriptions..."
              className="pl-8"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <Select
            value={statusFilter || "all-statuses"}
            onValueChange={(value) => setStatusFilter(value === "all-statuses" ? null : value)}
          >
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all-statuses">All Statuses</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={() => setIsAddDialogOpen(true)}>
          <PlusCircle className="h-4 w-4 mr-2" />
          New Prescription
        </Button>
      </div>

      <Card>
        {prescriptionsLoading ? (
          <div className="p-8 text-center">Loading prescriptions...</div>
        ) : filteredPrescriptions && filteredPrescriptions.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Patient</TableHead>
                <TableHead>Doctor</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Diagnosis</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredPrescriptions.map((prescription) => (
                <TableRow key={prescription.id}>
                  <TableCell className="font-medium">{prescription.patient_name}</TableCell>
                  <TableCell>{prescription.doctor_name}</TableCell>
                  <TableCell>
                    {prescription.prescription_date 
                      ? format(new Date(prescription.prescription_date), "MMM d, yyyy") 
                      : "-"}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={
                        prescription.status === "active"
                          ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300"
                          : prescription.status === "completed"
                          ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300"
                          : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300"
                      }
                    >
                      {prescription.status || "Active"}
                    </Badge>
                  </TableCell>
                  <TableCell className="max-w-[200px] truncate">
                    {prescription.diagnosis || "-"}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end space-x-2">
                      <Button variant="ghost" size="icon" onClick={() => handleView(prescription)}>
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleEdit(prescription)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(prescription)}>
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <div className="p-8 text-center text-muted-foreground">
            {searchTerm || statusFilter
              ? "No prescriptions match your search criteria."
              : "No prescriptions found. Create your first prescription."}
          </div>
        )}
      </Card>

      {/* View Prescription Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="sm:max-w-[700px]">
          <DialogHeader>
            <DialogTitle>Prescription Details</DialogTitle>
          </DialogHeader>
          {currentPrescription && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h3 className="text-sm font-medium">Patient</h3>
                  <p>{currentPrescription.patient_name}</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium">Doctor</h3>
                  <p>{currentPrescription.doctor_name}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h3 className="text-sm font-medium">Date</h3>
                  <p>
                    {currentPrescription.prescription_date
                      ? format(new Date(currentPrescription.prescription_date), "MMM d, yyyy")
                      : "-"}
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-medium">Status</h3>
                  <Badge
                    variant="outline"
                    className={
                      currentPrescription.status === "active"
                        ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300"
                        : currentPrescription.status === "completed"
                        ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300"
                        : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300"
                    }
                  >
                    {currentPrescription.status || "Active"}
                  </Badge>
                </div>
              </div>
              <div>
                <h3 className="text-sm font-medium">Diagnosis</h3>
                <p>{currentPrescription.diagnosis || "-"}</p>
              </div>
              <div>
                <h3 className="text-sm font-medium">Notes</h3>
                <p>{currentPrescription.notes || "-"}</p>
              </div>
              
              <div className="border-t pt-4">
                <h3 className="text-lg font-medium mb-2">Medications</h3>
                {itemsLoading ? (
                  <div>Loading medications...</div>
                ) : prescriptionItems && prescriptionItems.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Medication</TableHead>
                        <TableHead>Dosage</TableHead>
                        <TableHead>Frequency</TableHead>
                        <TableHead>Duration</TableHead>
                        <TableHead>Quantity</TableHead>
                        <TableHead>Instructions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {prescriptionItems.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell>{item.medication_name}</TableCell>
                          <TableCell>{item.dosage}</TableCell>
                          <TableCell>{item.frequency}</TableCell>
                          <TableCell>{item.duration || "-"}</TableCell>
                          <TableCell>{item.quantity}</TableCell>
                          <TableCell>{item.instructions || "-"}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="text-center text-muted-foreground">
                    No medications added to this prescription.
                  </div>
                )}
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsViewDialogOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Prescription Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>New Prescription</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="patient_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Patient</FormLabel>
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select patient" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {patients?.map((patient) => (
                          <SelectItem key={patient.id} value={patient.id}>
                            {patient.first_name} {patient.last_name} ({patient.patient_type}) {patient.contact_number ? `- ${patient.contact_number}` : ''}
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
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select doctor" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {doctors?.map((doctor) => (
                          <SelectItem key={doctor.id} value={doctor.id}>
                            {doctor.name}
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
                name="diagnosis"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Diagnosis</FormLabel>
                    <FormControl>
                      <Textarea {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="border-t pt-4">
                <h3 className="text-lg font-medium mb-4">Medications</h3>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium">Medication Name</label>
                      <Input
                        value={medicationForm.name}
                        onChange={(e) => setMedicationForm({...medicationForm, name: e.target.value})}
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium">Dosage</label>
                      <Input
                        value={medicationForm.dosage}
                        onChange={(e) => setMedicationForm({...medicationForm, dosage: e.target.value})}
                        placeholder="e.g., 500mg"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium">Frequency</label>
                      <Input
                        value={medicationForm.frequency}
                        onChange={(e) => setMedicationForm({...medicationForm, frequency: e.target.value})}
                        placeholder="e.g., Twice daily"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium">Duration</label>
                      <Input
                        value={medicationForm.duration}
                        onChange={(e) => setMedicationForm({...medicationForm, duration: e.target.value})}
                        placeholder="e.g., 7 days"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium">Quantity</label>
                      <Input
                        type="number"
                        value={medicationForm.quantity}
                        onChange={(e) => setMedicationForm({...medicationForm, quantity: e.target.value})}
                        min="1"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium">Instructions</label>
                    <Textarea
                      value={medicationForm.instructions}
                      onChange={(e) => setMedicationForm({...medicationForm, instructions: e.target.value})}
                      placeholder="Special instructions for this medication"
                    />
                  </div>
                  <Button type="button" variant="outline" onClick={handleAddMedication}>
                    Add Medication
                  </Button>
                </div>
                
                {medications.length > 0 && (
                  <div className="mt-4">
                    <h4 className="text-sm font-medium mb-2">Added Medications</h4>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Medication</TableHead>
                          <TableHead>Dosage</TableHead>
                          <TableHead>Frequency</TableHead>
                          <TableHead>Quantity</TableHead>
                          <TableHead></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {medications.map((med) => (
                          <TableRow key={med.id}>
                            <TableCell>{med.name}</TableCell>
                            <TableCell>{med.dosage}</TableCell>
                            <TableCell>{med.frequency}</TableCell>
                            <TableCell>{med.quantity}</TableCell>
                            <TableCell>
                              <Button 
                                variant="ghost" 
                                size="sm"
                                onClick={() => handleRemoveMedication(med.id)}
                              >
                                <Trash2 className="h-4 w-4 text-red-500" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
              
              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes</FormLabel>
                    <FormControl>
                      <Textarea {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createPrescription.isPending}>
                  {createPrescription.isPending ? "Creating..." : "Create Prescription"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Edit Prescription Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Edit Prescription</DialogTitle>
          </DialogHeader>
          {currentPrescription && (
            <Form {...editForm}>
              <form onSubmit={editForm.handleSubmit(onEditSubmit)} className="space-y-4">
                <div>
                  <label className="text-sm font-medium">Patient</label>
                  <p className="mt-1">{currentPrescription.patient_name}</p>
                </div>
                
                <FormField
                  control={editForm.control}
                  name="doctor_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Doctor</FormLabel>
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select doctor" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {doctors?.map((doctor) => (
                            <SelectItem key={doctor.id} value={doctor.id}>
                              {doctor.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={editForm.control}
                  name="diagnosis"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Diagnosis</FormLabel>
                      <FormControl>
                        <Textarea {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={editForm.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notes</FormLabel>
                      <FormControl>
                        <Textarea {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={editForm.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Status</FormLabel>
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                      >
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
                
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={updatePrescription.isPending}>
                    {updatePrescription.isPending ? "Updating..." : "Update Prescription"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Prescription Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Confirm Delete</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            Are you sure you want to delete this prescription? This action cannot be undone.
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={() => deletePrescription.mutate()}
              disabled={deletePrescription.isPending}
            >
              {deletePrescription.isPending ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
