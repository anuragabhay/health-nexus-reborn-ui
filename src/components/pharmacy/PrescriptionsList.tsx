import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PlusCircle, FileText, Search, Filter, RefreshCcw } from "lucide-react";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { Textarea } from "@/components/ui/textarea";
import { BillingItemsEditor, BillingItem } from "@/components/billing/BillingItemsEditor";
import { format } from "date-fns";

interface Doctor {
  id: string;
  name: string;
  specialization: string;
}

interface Patient {
  id: string;
  first_name: string;
  last_name: string;
}

interface Medication {
  id: string;
  name: string;
  dosage: string | null;
  price: number | null;
}

interface PrescriptionItem {
  id: string;
  prescription_id: string;
  medication_id: string;
  medication_name: string;
  dosage: string;
  quantity: number;
  frequency: string;
  duration: string | null;
  instructions: string | null;
}

interface Prescription {
  id: string;
  patient_id: string;
  doctor_id: string | null;
  prescription_date: string;
  status: string;
  diagnosis: string | null;
  notes: string | null;
  patient_name?: string;
  doctor_name?: string;
  items?: PrescriptionItem[];
}

export function PrescriptionsList() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedPrescription, setSelectedPrescription] = useState<Prescription | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [prescriptionItems, setPrescriptionItems] = useState<BillingItem[]>([]);
  const queryClient = useQueryClient();

  const form = useForm({
    defaultValues: {
      patient_id: "",
      doctor_id: "",
      diagnosis: "",
      notes: "",
    },
  });

  const { data: prescriptions, isLoading: prescriptionsLoading, refetch } = useQuery({
    queryKey: ["prescriptions"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("prescriptions")
        .select(`
          *,
          patient:patient_id(first_name, last_name),
          doctor:doctor_id(name)
        `)
        .order("prescription_date", { ascending: false });

      if (error) {
        toast.error("Failed to load prescriptions");
        throw error;
      }
      
      return data.map((p: any) => ({
        ...p,
        patient_name: p.patient ? `${p.patient.first_name} ${p.patient.last_name}` : "Unknown Patient",
        doctor_name: p.doctor ? p.doctor.name : "Unknown Doctor"
      })) as Prescription[];
    },
  });

  const { data: patients } = useQuery({
    queryKey: ["patients"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("patients")
        .select("id, first_name, last_name")
        .order("last_name");
      
      if (error) {
        toast.error("Failed to load patients");
        throw error;
      }
      
      return data as Patient[];
    },
  });

  const { data: doctors } = useQuery({
    queryKey: ["doctors"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("doctors")
        .select("id, name, specialization")
        .order("name");
      
      if (error) {
        toast.error("Failed to load doctors");
        throw error;
      }
      
      return data as Doctor[];
    },
  });

  const { data: medications } = useQuery({
    queryKey: ["medications"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("medications")
        .select("id, name, dosage, price")
        .order("name");
      
      if (error) {
        toast.error("Failed to load medications");
        throw error;
      }
      
      return data as Medication[];
    },
  });

  const createPrescription = useMutation({
    mutationFn: async (data: any) => {
      const { data: newPrescription, error } = await supabase
        .from("prescriptions")
        .insert({
          patient_id: data.patient_id,
          doctor_id: data.doctor_id || null,
          prescription_date: new Date().toISOString(),
          status: "active",
          diagnosis: data.diagnosis || null,
          notes: data.notes || null,
        })
        .select();
      
      if (error || !newPrescription || newPrescription.length === 0) {
        toast.error("Failed to create prescription");
        throw error || new Error("Failed to create prescription");
      }
      
      const prescriptionId = newPrescription[0].id;
      
      if (prescriptionItems.length > 0) {
        const items = prescriptionItems.map(item => ({
          prescription_id: prescriptionId,
          medication_id: item.item_id,
          medication_name: item.item_description,
          quantity: item.quantity,
          dosage: "As directed",
          frequency: "As needed",
          duration: `${item.quantity} days`,
          instructions: null,
        }));
        
        const { error: itemsError } = await supabase
          .from("prescription_items")
          .insert(items);
        
        if (itemsError) {
          toast.error("Failed to add prescription items");
          throw itemsError;
        }
      }
      
      return newPrescription[0];
    },
    onSuccess: () => {
      toast.success("Prescription created successfully");
      setIsDialogOpen(false);
      form.reset();
      setPrescriptionItems([]);
      queryClient.invalidateQueries({ queryKey: ["prescriptions"] });
    },
    onError: (error) => {
      console.error("Error creating prescription:", error);
      toast.error("Failed to create prescription: " + (error as Error).message);
    },
  });

  const filteredPrescriptions = prescriptions?.filter(prescription => {
    const matchesSearch = 
      prescription.patient_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      prescription.doctor_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (prescription.diagnosis && prescription.diagnosis.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesStatus = statusFilter ? prescription.status === statusFilter : true;
    
    return matchesSearch && matchesStatus;
  });

  const handleViewPrescription = async (prescription: Prescription) => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from("prescription_items")
        .select("*")
        .eq("prescription_id", prescription.id);
      
      if (error) throw error;
      
      const prescriptionWithItems = {
        ...prescription,
        items: data as PrescriptionItem[]
      };
      
      setSelectedPrescription(prescriptionWithItems);
      setIsDialogOpen(true);
      setIsEditing(false);
      setIsLoading(false);
    } catch (error) {
      console.error("Error fetching prescription items:", error);
      toast.error("Failed to load prescription details");
      setIsLoading(false);
    }
  };

  const onSubmit = (data: any) => {
    if (prescriptionItems.length === 0) {
      toast.error("Please add at least one medication to the prescription");
      return;
    }
    
    createPrescription.mutate(data);
  };

  const handleAddPrescription = () => {
    setSelectedPrescription(null);
    setIsEditing(true);
    setIsDialogOpen(true);
    setPrescriptionItems([]);
    form.reset();
  };

  const handleUpdatePrescriptionStatus = async (id: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from("prescriptions")
        .update({ status: newStatus })
        .eq("id", id);
      
      if (error) throw error;
      
      toast.success(`Prescription marked as ${newStatus}`);
      refetch();
      setIsDialogOpen(false);
    } catch (error) {
      console.error("Error updating prescription status:", error);
      toast.error("Failed to update prescription status");
    }
  };

  const medicationsAsBillingItems = medications?.map(med => ({
    id: med.id,
    item_id: med.id,
    item_description: med.name + (med.dosage ? ` (${med.dosage})` : ""),
    unit_price: med.price || 0,
    quantity: 1,
    discount: 0,
    total_price: med.price || 0,
    item_type: "medication"
  })) || [];

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div className="flex items-center space-x-2">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search prescriptions..."
              className="pl-8"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[160px]">
              <Filter className="h-4 w-4 mr-2" />
              <span>{statusFilter || "Filter by status"}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All Statuses</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>

          <Button variant="outline" size="icon" onClick={() => refetch()}>
            <RefreshCcw className="h-4 w-4" />
          </Button>
        </div>
        
        <Button onClick={handleAddPrescription}>
          <PlusCircle className="mr-2 h-4 w-4" /> New Prescription
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">Prescriptions</CardTitle>
        </CardHeader>
        <CardContent>
          {prescriptionsLoading ? (
            <div className="text-center py-8">Loading prescriptions...</div>
          ) : filteredPrescriptions && filteredPrescriptions.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Patient</TableHead>
                  <TableHead>Doctor</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Diagnosis</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPrescriptions.map((prescription) => (
                  <TableRow key={prescription.id}>
                    <TableCell className="font-medium">{prescription.patient_name}</TableCell>
                    <TableCell>{prescription.doctor_name}</TableCell>
                    <TableCell>{new Date(prescription.prescription_date).toLocaleDateString()}</TableCell>
                    <TableCell className="max-w-[200px] truncate">{prescription.diagnosis || "—"}</TableCell>
                    <TableCell>
                      <Badge
                        className={
                          prescription.status === "active"
                            ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300"
                            : prescription.status === "completed"
                            ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300"
                            : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300"
                        }
                      >
                        {prescription.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" onClick={() => handleViewPrescription(prescription)}>
                        <FileText className="h-4 w-4 mr-2" /> View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              {searchTerm || statusFilter ? "No prescriptions match your filters" : "No prescriptions found"}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[800px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {isEditing ? "New Prescription" : "Prescription Details"}
            </DialogTitle>
          </DialogHeader>
          
          {isEditing ? (
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                            {patients?.map((patient) => (
                              <SelectItem key={patient.id} value={patient.id || "unknown-id"}>
                                {patient.first_name} {patient.last_name}
                              </SelectItem>
                            ))}
                            {(!patients || patients.length === 0) && (
                              <SelectItem value="no-patients-available">No patients available</SelectItem>
                            )}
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
                            {doctors?.map((doctor) => (
                              <SelectItem key={doctor.id} value={doctor.id || "unknown-id"}>
                                {doctor.name} - {doctor.specialization}
                              </SelectItem>
                            ))}
                            {(!doctors || doctors.length === 0) && (
                              <SelectItem value="no-doctors-available">No doctors available</SelectItem>
                            )}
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
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notes</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Additional notes for this prescription..." 
                          className="min-h-[80px]" 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <div>
                  <h3 className="text-lg font-medium mb-4">Medications</h3>
                  <BillingItemsEditor 
                    items={prescriptionItems}
                    onChange={(updatedItems) => setPrescriptionItems(updatedItems)}
                    onItemsUpdate={setPrescriptionItems}
                    availableItems={medicationsAsBillingItems}
                    showItemSelector={true}
                  />
                </div>

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createPrescription.isPending}>
                    {createPrescription.isPending ? "Creating..." : "Create Prescription"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          ) : selectedPrescription ? (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground">Patient</h3>
                  <p className="text-base">{selectedPrescription.patient_name}</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground">Doctor</h3>
                  <p className="text-base">{selectedPrescription.doctor_name}</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground">Date</h3>
                  <p className="text-base">
                    {format(new Date(selectedPrescription.prescription_date), "PPP")}
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground">Status</h3>
                  <Badge
                    className={
                      selectedPrescription.status === "active"
                        ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300"
                        : selectedPrescription.status === "completed"
                        ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300"
                        : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300"
                    }
                  >
                    {selectedPrescription.status}
                  </Badge>
                </div>
              </div>
              
              <div>
                <h3 className="text-sm font-medium text-muted-foreground">Diagnosis</h3>
                <p className="text-base">{selectedPrescription.diagnosis || "Not provided"}</p>
              </div>
              
              {selectedPrescription.notes && (
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground">Notes</h3>
                  <p className="text-base">{selectedPrescription.notes}</p>
                </div>
              )}
              
              <div>
                <h3 className="text-lg font-medium mb-2">Medications</h3>
                {selectedPrescription.items && selectedPrescription.items.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Medication</TableHead>
                        <TableHead>Dosage</TableHead>
                        <TableHead>Frequency</TableHead>
                        <TableHead>Quantity</TableHead>
                        <TableHead>Duration</TableHead>
                        <TableHead>Instructions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {selectedPrescription.items.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell className="font-medium">{item.medication_name}</TableCell>
                          <TableCell>{item.dosage}</TableCell>
                          <TableCell>{item.frequency}</TableCell>
                          <TableCell>{item.quantity}</TableCell>
                          <TableCell>{item.duration || "—"}</TableCell>
                          <TableCell>{item.instructions || "—"}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <p className="text-muted-foreground">No medications in this prescription</p>
                )}
              </div>

              <DialogFooter>
                {selectedPrescription.status === "active" && (
                  <>
                    <Button 
                      onClick={() => handleUpdatePrescriptionStatus(selectedPrescription.id, "completed")}
                      variant="outline"
                      className="bg-blue-100 text-blue-800 hover:bg-blue-200"
                    >
                      Mark as Completed
                    </Button>
                    <Button 
                      onClick={() => handleUpdatePrescriptionStatus(selectedPrescription.id, "cancelled")}
                      variant="outline"
                      className="bg-red-100 text-red-800 hover:bg-red-200"
                    >
                      Cancel Prescription
                    </Button>
                  </>
                )}
                <Button onClick={() => setIsDialogOpen(false)}>Close</Button>
              </DialogFooter>
            </div>
          ) : (
            <div className="flex justify-center items-center h-40">
              <RefreshCcw className="h-8 w-8 animate-spin text-primary" />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
