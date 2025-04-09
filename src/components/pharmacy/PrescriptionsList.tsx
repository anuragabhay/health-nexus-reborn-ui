
import React, { useState, useEffect } from 'react';
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/components/ui/use-toast";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { format } from "date-fns";
import { Eye, Trash, Edit, Plus, Search, FileText } from "lucide-react";

interface Prescription {
  id: string;
  patient_id: string;
  doctor_id: string | null;
  prescription_date: string;
  diagnosis: string | null;
  status: string;
  notes: string | null;
  patient_name?: string;
  doctor_name?: string;
}

export function PrescriptionsList() {
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [filteredPrescriptions, setFilteredPrescriptions] = useState<Prescription[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState("");
  const [isDetailView, setIsDetailView] = useState(false);
  const [currentPrescriptionId, setCurrentPrescriptionId] = useState<string | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [prescriptionToDelete, setPrescriptionToDelete] = useState<Prescription | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchPrescriptions();
  }, []);

  useEffect(() => {
    if (prescriptions.length > 0) {
      filterPrescriptions();
    }
  }, [prescriptions, statusFilter, searchTerm]);

  const fetchPrescriptions = async () => {
    setIsLoading(true);
    try {
      // Join with patients and doctors tables to get names
      const { data, error } = await supabase
        .from('prescriptions')
        .select(`
          *,
          patients:patient_id (first_name, last_name),
          doctors:doctor_id (name)
        `)
        .order('prescription_date', { ascending: false });

      if (error) throw error;

      // Process data to include patient and doctor names
      const processedData = data.map(prescription => ({
        ...prescription,
        patient_name: prescription.patients ? 
          `${prescription.patients.first_name} ${prescription.patients.last_name}` : 
          'Unknown Patient',
        doctor_name: prescription.doctors?.name || 'Unknown Doctor'
      }));

      setPrescriptions(processedData);
      setFilteredPrescriptions(processedData);
    } catch (error: any) {
      console.error('Error fetching prescriptions:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load prescriptions. Please try again."
      });
    } finally {
      setIsLoading(false);
    }
  };

  const filterPrescriptions = () => {
    let filtered = [...prescriptions];
    
    // Filter by status if selected
    if (statusFilter) {
      filtered = filtered.filter(p => p.status === statusFilter);
    }
    
    // Filter by search term (patient name, doctor name, or diagnosis)
    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      filtered = filtered.filter(p => 
        p.patient_name?.toLowerCase().includes(search) ||
        p.doctor_name?.toLowerCase().includes(search) ||
        p.diagnosis?.toLowerCase().includes(search)
      );
    }
    
    setFilteredPrescriptions(filtered);
  };

  const confirmDelete = (prescription: Prescription) => {
    setPrescriptionToDelete(prescription);
    setIsDeleteDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!prescriptionToDelete) return;

    try {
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
    } catch (error: any) {
      console.error('Error deleting prescription:', error);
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

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge>Active</Badge>;
      case 'completed':
        return <Badge className="bg-green-600">Completed</Badge>;
      case 'cancelled':
        return <Badge variant="destructive">Cancelled</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row justify-between gap-4">
        <div className="relative w-full md:w-64">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search prescriptions..."
            className="pl-8"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <div className="flex gap-2">
          <Select value={statusFilter} onValueChange={setStatusFilter} className="w-40">
            <SelectTrigger>
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All Statuses</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
          
          <Button variant="outline" onClick={() => fetchPrescriptions()}>
            Refresh
          </Button>
          
          <Button>
            <Plus className="mr-2 h-4 w-4" /> New Prescription
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Prescriptions</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
              <p className="mt-2">Loading prescriptions...</p>
            </div>
          ) : filteredPrescriptions.length === 0 ? (
            <div className="text-center py-8">
              <FileText className="h-12 w-12 mx-auto text-muted-foreground" />
              <p className="mt-2 text-muted-foreground">
                No prescriptions found. {searchTerm || statusFilter ? 'Try adjusting your filters.' : ''}
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead>Prescribed By</TableHead>
                  <TableHead>Diagnosis</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPrescriptions.map((prescription) => (
                  <TableRow key={prescription.id}>
                    <TableCell>
                      {format(new Date(prescription.prescription_date), "MMM d, yyyy")}
                    </TableCell>
                    <TableCell className="font-medium">{prescription.patient_name}</TableCell>
                    <TableCell>{prescription.doctor_name}</TableCell>
                    <TableCell>{prescription.diagnosis || 'N/A'}</TableCell>
                    <TableCell>{getStatusBadge(prescription.status)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end space-x-2">
                        <Button variant="outline" size="sm" onClick={() => {
                          setCurrentPrescriptionId(prescription.id);
                          setIsDetailView(true);
                        }}>
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button variant="outline" size="sm">
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => confirmDelete(prescription)}
                        >
                          <Trash className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Deletion</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this prescription? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
