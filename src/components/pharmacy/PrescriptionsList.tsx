
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { PrescriptionForm } from "./PrescriptionForm";
import { PrescriptionDetails } from "./PrescriptionDetails";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Plus, FileText, RefreshCcw, Search, Trash2, Calendar } from "lucide-react";

interface Prescription {
  id: string;
  patient_id: string;
  doctor_id: string | null;
  prescription_date: string;
  diagnosis: string | null;
  notes: string | null;
  status: string | null;
  patient_name?: string;
  doctor_name?: string;
}

export function PrescriptionsList() {
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [filteredPrescriptions, setFilteredPrescriptions] = useState<Prescription[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddingPrescription, setIsAddingPrescription] = useState(false);
  const [isViewingPrescription, setIsViewingPrescription] = useState(false);
  const [currentPrescription, setCurrentPrescription] = useState<Prescription | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [prescriptionToDelete, setPrescriptionToDelete] = useState<Prescription | null>(null);
  
  const { toast } = useToast();

  useEffect(() => {
    fetchPrescriptions();
  }, []);

  useEffect(() => {
    if (prescriptions.length > 0) {
      let filtered = [...prescriptions];
      
      if (searchTerm) {
        filtered = filtered.filter(prescription => 
          prescription.patient_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          prescription.doctor_name?.toLowerCase().includes(searchTerm.toLowerCase())
        );
      }
      
      if (statusFilter) {
        filtered = filtered.filter(prescription => prescription.status === statusFilter);
      }
      
      setFilteredPrescriptions(filtered);
    }
  }, [prescriptions, searchTerm, statusFilter]);

  const fetchPrescriptions = async () => {
    setIsLoading(true);
    try {
      // Fetch prescriptions joined with patient and doctor information
      const { data, error } = await supabase
        .from('prescriptions')
        .select(`
          *,
          patients:patient_id (first_name, last_name),
          doctors:doctor_id (name)
        `)
        .order('prescription_date', { ascending: false });

      if (error) throw error;

      // Process the data to include patient and doctor names directly in the prescription objects
      const processedData = data?.map(item => ({
        ...item,
        patient_name: item.patients ? `${item.patients.first_name} ${item.patients.last_name}` : 'Unknown Patient',
        doctor_name: item.doctors ? item.doctors.name : 'Unknown Doctor'
      }));

      setPrescriptions(processedData || []);
      setFilteredPrescriptions(processedData || []);
    } catch (error) {
      console.error("Error fetching prescriptions:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load prescriptions. Please try again."
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleViewPrescription = (prescription: Prescription) => {
    setCurrentPrescription(prescription);
    setIsViewingPrescription(true);
  };

  const handleDelete = async () => {
    if (!prescriptionToDelete) return;
    
    try {
      // Delete prescription (cascade will handle prescription items due to foreign key)
      const { error } = await supabase
        .from('prescriptions')
        .delete()
        .eq('id', prescriptionToDelete.id);

      if (error) throw error;

      setPrescriptions(prescriptions.filter(p => p.id !== prescriptionToDelete.id));
      toast({
        title: "Prescription Deleted",
        description: "The prescription has been successfully deleted."
      });
    } catch (error) {
      console.error("Error deleting prescription:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to delete prescription. Please try again."
      });
    } finally {
      setIsDeleteDialogOpen(false);
      setPrescriptionToDelete(null);
    }
  };

  const confirmDelete = (prescription: Prescription) => {
    setPrescriptionToDelete(prescription);
    setIsDeleteDialogOpen(true);
  };

  const handlePrescriptionSuccess = () => {
    setIsAddingPrescription(false);
    setIsViewingPrescription(false);
    setCurrentPrescription(null);
    fetchPrescriptions();
  };

  return (
    <div className="space-y-4">
      {isAddingPrescription ? (
        <PrescriptionForm onCancel={() => setIsAddingPrescription(false)} onSuccess={handlePrescriptionSuccess} />
      ) : isViewingPrescription && currentPrescription ? (
        <PrescriptionDetails 
          prescriptionId={currentPrescription.id}
          onBack={() => {
            setIsViewingPrescription(false);
            setCurrentPrescription(null);
          }} 
          onUpdate={handlePrescriptionSuccess}
        />
      ) : (
        <>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div>
                <CardTitle>Prescriptions</CardTitle>
                <CardDescription>
                  View and manage patient prescriptions
                </CardDescription>
              </div>
              <Button onClick={() => setIsAddingPrescription(true)}>
                <Plus className="mr-2 h-4 w-4" /> New Prescription
              </Button>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col space-y-4 md:flex-row md:space-y-0 md:space-x-4 mb-4">
                <div className="relative md:w-2/3">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by patient or doctor name..."
                    className="pl-8"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter} className="md:w-1/3">
                  <SelectTrigger>
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All Statuses</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
                <Button variant="outline" onClick={fetchPrescriptions} className="md:w-auto">
                  <RefreshCcw className="mr-2 h-4 w-4" /> Refresh
                </Button>
              </div>

              {isLoading ? (
                <div className="flex justify-center items-center py-10">
                  <RefreshCcw className="h-8 w-8 animate-spin text-primary" />
                </div>
              ) : filteredPrescriptions.length === 0 ? (
                <div className="text-center py-10">
                  <p className="text-muted-foreground">No prescriptions found. Create a new prescription or adjust your filters.</p>
                </div>
              ) : (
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
                    {filteredPrescriptions.map((prescription) => {
                      const statusVariant = 
                        prescription.status === "active" ? "secondary" : 
                        prescription.status === "completed" ? "success" : "destructive";
                      
                      return (
                        <TableRow key={prescription.id}>
                          <TableCell className="font-medium">{prescription.patient_name}</TableCell>
                          <TableCell>{prescription.doctor_name}</TableCell>
                          <TableCell>
                            <div className="flex items-center">
                              <Calendar className="mr-2 h-4 w-4 text-muted-foreground" />
                              {format(new Date(prescription.prescription_date), "MMM d, yyyy")}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={statusVariant}>
                              {prescription.status || "Unknown"}
                            </Badge>
                          </TableCell>
                          <TableCell>{prescription.diagnosis || "N/A"}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end space-x-2">
                              <Button 
                                variant="outline" 
                                size="sm" 
                                onClick={() => handleViewPrescription(prescription)}
                              >
                                <FileText className="h-4 w-4" />
                              </Button>
                              <Button 
                                variant="outline" 
                                size="sm" 
                                onClick={() => confirmDelete(prescription)}
                              >
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Prescription</AlertDialogTitle>
                <AlertDialogDescription>
                  Are you sure you want to delete this prescription for {prescriptionToDelete?.patient_name}? 
                  This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction 
                  onClick={handleDelete}
                  className="bg-destructive text-destructive-foreground"
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      )}
    </div>
  );
}
