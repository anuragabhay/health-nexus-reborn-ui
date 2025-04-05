
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Plus, Search, FileText, Trash, Edit, Download } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { format } from "date-fns";
import { toast } from "sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card } from "@/components/ui/card";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { supabase } from "@/integrations/supabase/client";

// Define the raw health record type from the database
type RawHealthRecord = {
  id: string;
  patient_id: string;
  date: string;
  blood_pressure_systolic: number | null;
  blood_pressure_diastolic: number | null;
  heart_rate: number | null;
  blood_sugar: number | null;
  weight: number | null;
  height: number | null;
  bmi: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

// Define health record type with the added patientName field
type HealthRecord = RawHealthRecord & {
  patientName?: string;
};

type Patient = {
  id: string;
  first_name: string;
  last_name: string;
};

// Form for creating/editing health records
type HealthRecordFormValues = {
  patient_id: string;
  blood_pressure_systolic: number | null;
  blood_pressure_diastolic: number | null;
  heart_rate: number | null;
  blood_sugar: number | null;
  weight: number | null;
  height: number | null;
  bmi: number | null;
  notes: string | null;
};

// Fetch health records with patient names
const fetchHealthRecords = async (): Promise<HealthRecord[]> => {
  // First, get all health records
  const { data: healthRecordsData, error: healthRecordsError } = await supabase
    .from("health_records")
    .select("*")
    .order("date", { ascending: false });

  if (healthRecordsError) {
    throw healthRecordsError;
  }

  if (!healthRecordsData || healthRecordsData.length === 0) {
    return [];
  }

  // Extract patient IDs to fetch patient information
  const patientIds = [...new Set(healthRecordsData.map((record) => record.patient_id))];

  // Fetch patient details for all records
  const { data: patientsData, error: patientsError } = await supabase
    .from("patients")
    .select("id, first_name, last_name")
    .in("id", patientIds);

  if (patientsError) {
    console.error("Error fetching patients:", patientsError);
    // Still return records even if patient fetch fails
    return healthRecordsData as HealthRecord[];
  }

  // Map patient names to health records
  const recordsWithPatientNames = healthRecordsData.map((record) => {
    const patient = patientsData?.find((p) => p.id === record.patient_id);
    return {
      ...record,
      patientName: patient 
        ? `${patient.first_name} ${patient.last_name}` 
        : "Unknown Patient",
    } as HealthRecord;
  });

  return recordsWithPatientNames;
};

// Fetch patients for the dropdown
const fetchPatients = async () => {
  const { data, error } = await supabase
    .from("patients")
    .select("id, first_name, last_name")
    .order("last_name", { ascending: true });

  if (error) throw error;
  return data || [];
};

export default function HealthRecordsPage() {
  const [selectedRecord, setSelectedRecord] = useState<HealthRecord | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);

  // Fetch health records
  const { 
    data: healthRecords = [], 
    isLoading, 
    error, 
    refetch 
  } = useQuery({
    queryKey: ["healthRecords"],
    queryFn: fetchHealthRecords,
  });

  // Fetch patients for dropdown
  const { 
    data: patients = [],
    isLoading: isLoadingPatients 
  } = useQuery({
    queryKey: ["patients"],
    queryFn: fetchPatients,
  });

  // Form setup
  const form = useForm<HealthRecordFormValues>({
    defaultValues: {
      patient_id: "",
      blood_pressure_systolic: null,
      blood_pressure_diastolic: null,
      heart_rate: null,
      blood_sugar: null,
      weight: null,
      height: null,
      bmi: null,
      notes: "",
    },
  });

  // Reset form when editing different record
  useEffect(() => {
    if (selectedRecord && isEditing) {
      form.reset({
        patient_id: selectedRecord.patient_id,
        blood_pressure_systolic: selectedRecord.blood_pressure_systolic,
        blood_pressure_diastolic: selectedRecord.blood_pressure_diastolic,
        heart_rate: selectedRecord.heart_rate,
        blood_sugar: selectedRecord.blood_sugar,
        weight: selectedRecord.weight,
        height: selectedRecord.height,
        bmi: selectedRecord.bmi || null,
        notes: selectedRecord.notes || "",
      });
    } else if (isCreating) {
      form.reset({
        patient_id: "",
        blood_pressure_systolic: null,
        blood_pressure_diastolic: null,
        heart_rate: null,
        blood_sugar: null,
        weight: null,
        height: null,
        bmi: null,
        notes: "",
      });
    }
  }, [selectedRecord, isEditing, isCreating, form]);

  // Auto calculate BMI when height and weight change
  useEffect(() => {
    const subscription = form.watch((value, { name }) => {
      if ((name === "height" || name === "weight") && value.height && value.weight) {
        const heightInMeters = Number(value.height) / 100; // Convert cm to meters
        const weightInKg = Number(value.weight);
        if (heightInMeters > 0) {
          const bmi = weightInKg / (heightInMeters * heightInMeters);
          form.setValue("bmi", parseFloat(bmi.toFixed(1)));
        }
      }
    });

    return () => subscription.unsubscribe();
  }, [form]);

  const onSubmit = async (data: HealthRecordFormValues) => {
    try {
      if (isCreating) {
        // Create new record
        const { error } = await supabase
          .from("health_records")
          .insert([data]);
        
        if (error) throw error;
        toast.success("Health record created successfully");
      } else if (isEditing && selectedRecord) {
        // Update existing record
        const { error } = await supabase
          .from("health_records")
          .update(data)
          .eq("id", selectedRecord.id);
        
        if (error) throw error;
        toast.success("Health record updated successfully");
      }
      
      // Close dialog and refetch data
      setDialogOpen(false);
      setIsCreating(false);
      setIsEditing(false);
      refetch();
    } catch (error: any) {
      toast.error(error.message || "An error occurred");
      console.error("Error saving health record:", error);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("Are you sure you want to delete this health record? This action cannot be undone.")) {
      try {
        const { error } = await supabase
          .from("health_records")
          .delete()
          .eq("id", id);
        
        if (error) throw error;
        toast.success("Health record deleted successfully");
        refetch();
      } catch (error: any) {
        toast.error(error.message || "Failed to delete health record");
        console.error("Error deleting health record:", error);
      }
    }
  };

  const handleDownload = (record: HealthRecord) => {
    // Create a formatted string of health record data
    const recordData = `
Health Record: ${record.id}
Patient: ${record.patientName || "Unknown"}
Date: ${format(new Date(record.date), "PPP")}
Blood Pressure: ${record.blood_pressure_systolic || '-'}/${record.blood_pressure_diastolic || '-'} mmHg
Heart Rate: ${record.heart_rate || '-'} bpm
Blood Sugar: ${record.blood_sugar || '-'} mg/dL
Weight: ${record.weight || '-'} kg
Height: ${record.height || '-'} cm
BMI: ${record.bmi || '-'}
Notes: ${record.notes || '-'}
    `.trim();

    // Create a Blob and download link
    const blob = new Blob([recordData], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `health-record-${record.id}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Filter health records based on search term
  const filteredRecords = searchTerm
    ? healthRecords.filter((record) => 
        record.patientName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        record.id.toLowerCase().includes(searchTerm.toLowerCase())
      )
    : healthRecords;

  return (
    <AppLayout>
      <PageHeader 
        title="Health Records" 
        subtitle="Manage patient health data and vital signs."
      >
        <Button onClick={() => {
          setIsCreating(true);
          setIsEditing(false);
          setSelectedRecord(null);
          setDialogOpen(true);
        }}>
          <Plus className="h-4 w-4 mr-2" />
          New Health Record
        </Button>
      </PageHeader>
      
      <div className="mb-6 flex flex-wrap gap-4">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search records..."
            className="pl-8"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>
      
      {isLoading ? (
        <Card className="p-6 text-center">
          <p className="text-muted-foreground">Loading health records...</p>
        </Card>
      ) : error ? (
        <Card className="p-6 text-center">
          <p className="text-red-500">Error loading health records</p>
          <p className="text-muted-foreground text-sm mt-2">Please try refreshing the page</p>
        </Card>
      ) : filteredRecords.length === 0 ? (
        <Card className="p-6 text-center">
          <p className="text-muted-foreground">No health records found</p>
          <p className="text-sm mt-2">Create new health records using the button above</p>
        </Card>
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[80px]">ID</TableHead>
                <TableHead>Patient Name</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Blood Pressure</TableHead>
                <TableHead>Heart Rate</TableHead>
                <TableHead>Blood Sugar</TableHead>
                <TableHead>BMI</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredRecords.map((record) => (
                <TableRow key={record.id}>
                  <TableCell className="font-medium">{record.id.split('-')[0]}</TableCell>
                  <TableCell>{record.patientName || "Unknown Patient"}</TableCell>
                  <TableCell>{format(new Date(record.date), "PP")}</TableCell>
                  <TableCell>
                    {record.blood_pressure_systolic && record.blood_pressure_diastolic
                      ? `${record.blood_pressure_systolic}/${record.blood_pressure_diastolic}`
                      : "—"}
                  </TableCell>
                  <TableCell>{record.heart_rate ? `${record.heart_rate} bpm` : "—"}</TableCell>
                  <TableCell>{record.blood_sugar ? `${record.blood_sugar} mg/dL` : "—"}</TableCell>
                  <TableCell>{record.bmi || "—"}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          setSelectedRecord(record);
                          setIsEditing(false);
                          setIsCreating(false);
                          setDialogOpen(true);
                        }}
                      >
                        <FileText className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          setSelectedRecord(record);
                          setIsEditing(true);
                          setIsCreating(false);
                          setDialogOpen(true);
                        }}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDownload(record)}
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(record.id)}
                      >
                        <Trash className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      {/* Dialog for viewing, creating or editing health records */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>
              {isCreating 
                ? "Create Health Record" 
                : isEditing 
                  ? "Edit Health Record" 
                  : "Health Record Details"}
            </DialogTitle>
          </DialogHeader>

          {(isCreating || isEditing) ? (
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="patient_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Patient</FormLabel>
                      <FormControl>
                        <select
                          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                          {...field}
                          disabled={isLoadingPatients}
                        >
                          <option value="">Select Patient</option>
                          {patients.map((patient) => (
                            <option key={patient.id} value={patient.id}>
                              {patient.first_name} {patient.last_name}
                            </option>
                          ))}
                        </select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="blood_pressure_systolic"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Systolic (mmHg)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            placeholder="120"
                            {...field}
                            value={field.value || ""}
                            onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : null)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="blood_pressure_diastolic"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Diastolic (mmHg)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            placeholder="80"
                            {...field}
                            value={field.value || ""}
                            onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : null)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="heart_rate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Heart Rate (bpm)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            placeholder="72"
                            {...field}
                            value={field.value || ""}
                            onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : null)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="blood_sugar"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Blood Sugar (mg/dL)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            placeholder="95"
                            {...field}
                            value={field.value || ""}
                            onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : null)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="weight"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Weight (kg)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.1"
                            placeholder="75.0"
                            {...field}
                            value={field.value || ""}
                            onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : null)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="height"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Height (cm)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.1"
                            placeholder="175.0"
                            {...field}
                            value={field.value || ""}
                            onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : null)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="bmi"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>BMI (auto-calculated)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.1"
                            placeholder="Auto-calculated"
                            disabled
                            {...field}
                            value={field.value || ""}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notes</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Enter any additional notes here..."
                          className="min-h-[100px]"
                          {...field}
                          value={field.value || ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <DialogFooter>
                  <DialogClose asChild>
                    <Button type="button" variant="outline">Cancel</Button>
                  </DialogClose>
                  <Button type="submit">
                    {isCreating ? "Create Record" : "Update Record"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          ) : selectedRecord ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground">Record ID</h3>
                  <p>{selectedRecord.id}</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground">Date</h3>
                  <p>{format(new Date(selectedRecord.date), "PPP")}</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground">Patient Name</h3>
                  <p>{selectedRecord.patientName || "Unknown Patient"}</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground">Blood Pressure</h3>
                  <p>{selectedRecord.blood_pressure_systolic && selectedRecord.blood_pressure_diastolic 
                    ? `${selectedRecord.blood_pressure_systolic}/${selectedRecord.blood_pressure_diastolic} mmHg` 
                    : "—"}
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground">Heart Rate</h3>
                  <p>{selectedRecord.heart_rate ? `${selectedRecord.heart_rate} bpm` : "—"}</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground">Blood Sugar</h3>
                  <p>{selectedRecord.blood_sugar ? `${selectedRecord.blood_sugar} mg/dL` : "—"}</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground">Weight</h3>
                  <p>{selectedRecord.weight ? `${selectedRecord.weight} kg` : "—"}</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground">Height</h3>
                  <p>{selectedRecord.height ? `${selectedRecord.height} cm` : "—"}</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground">BMI</h3>
                  <p>{selectedRecord.bmi || "—"}</p>
                </div>
              </div>
              <div>
                <h3 className="text-sm font-medium text-muted-foreground">Notes</h3>
                <p className="mt-1">{selectedRecord.notes || "—"}</p>
              </div>
              <DialogFooter>
                <DialogClose asChild>
                  <Button type="button" variant="outline">Close</Button>
                </DialogClose>
                <Button
                  onClick={() => {
                    setIsEditing(true);
                    setIsCreating(false);
                  }}
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Edit Record
                </Button>
              </DialogFooter>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
