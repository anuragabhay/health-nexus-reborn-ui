
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { Plus, Edit2, Trash2, RefreshCcw, Search, AlertTriangle } from "lucide-react";
import { MedicationForm } from "./MedicationForm";
import { format } from "date-fns";

interface Medication {
  id: string;
  name: string;
  description: string | null;
  dosage: string | null;
  price: number | null;
}

export function InventoryManagement() {
  const [medications, setMedications] = useState<Medication[]>([]);
  const [filteredMedications, setFilteredMedications] = useState<Medication[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [isAddingMedication, setIsAddingMedication] = useState(false);
  const [isEditingMedication, setIsEditingMedication] = useState(false);
  const [currentMedication, setCurrentMedication] = useState<Medication | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [medicationToDelete, setMedicationToDelete] = useState<Medication | null>(null);
  const [stockLevels, setStockLevels] = useState<Record<string, number>>({});
  
  const { toast } = useToast();

  useEffect(() => {
    fetchMedications();
  }, []);

  useEffect(() => {
    if (medications.length > 0) {
      let filtered = [...medications];
      
      if (searchTerm) {
        filtered = filtered.filter(medication => 
          medication.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
          medication.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          medication.dosage?.toLowerCase().includes(searchTerm.toLowerCase())
        );
      }
      
      setFilteredMedications(filtered);
    }
  }, [medications, searchTerm]);

  const fetchMedications = async () => {
    setIsLoading(true);
    try {
      // Fetch medications
      const { data, error } = await supabase
        .from('medications')
        .select('*')
        .order('name');

      if (error) throw error;

      setMedications(data || []);
      setFilteredMedications(data || []);
      
      // Simulate stock levels for demo (in a real app, this would come from the database)
      if (data) {
        const stock: Record<string, number> = {};
        data.forEach(med => {
          // Random stock between 0 and 100
          stock[med.id] = Math.floor(Math.random() * 100);
        });
        setStockLevels(stock);
      }
    } catch (error) {
      console.error("Error fetching medications:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load medications. Please try again."
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (medication: Medication) => {
    setCurrentMedication(medication);
    setIsEditingMedication(true);
  };

  const confirmDelete = (medication: Medication) => {
    setMedicationToDelete(medication);
    setIsDeleteDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!medicationToDelete) return;

    try {
      const { error } = await supabase
        .from('medications')
        .delete()
        .eq('id', medicationToDelete.id);

      if (error) throw error;

      setMedications(medications.filter(m => m.id !== medicationToDelete.id));
      toast({
        title: "Medication Deleted",
        description: `${medicationToDelete.name} has been removed from the system.`
      });
    } catch (error) {
      console.error("Error deleting medication:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to delete medication. It may be referenced in prescriptions."
      });
    } finally {
      setIsDeleteDialogOpen(false);
      setMedicationToDelete(null);
    }
  };

  const handleMedicationSuccess = () => {
    setIsAddingMedication(false);
    setIsEditingMedication(false);
    setCurrentMedication(null);
    fetchMedications();
  };

  const getStockStatus = (stockLevel: number) => {
    if (stockLevel <= 0) return { status: "Out of Stock", variant: "destructive" };
    if (stockLevel < 10) return { status: "Low Stock", variant: "warning" };
    return { status: "In Stock", variant: "success" };
  };

  return (
    <div className="space-y-6">
      {isAddingMedication || isEditingMedication ? (
        <MedicationForm 
          medication={currentMedication}
          onCancel={() => {
            setIsAddingMedication(false);
            setIsEditingMedication(false);
            setCurrentMedication(null);
          }}
          onSuccess={handleMedicationSuccess}
        />
      ) : (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle>Pharmacy Inventory</CardTitle>
              <CardDescription>
                Manage medication stock levels and inventory
              </CardDescription>
            </div>
            <Button onClick={() => setIsAddingMedication(true)}>
              <Plus className="mr-2 h-4 w-4" /> Add Medication
            </Button>
          </CardHeader>
          <CardContent>
            <div className="flex items-center mb-4">
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search medications..."
                  className="pl-8"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <Button variant="outline" onClick={fetchMedications} className="ml-2">
                <RefreshCcw className="h-4 w-4" />
              </Button>
            </div>

            {isLoading ? (
              <div className="flex justify-center items-center py-10">
                <RefreshCcw className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : filteredMedications.length === 0 ? (
              <div className="text-center py-10">
                <p className="text-muted-foreground">No medications found. Add your first medication or adjust your search.</p>
              </div>
            ) : (
              <div className="border rounded-md overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Dosage</TableHead>
                      <TableHead>Price</TableHead>
                      <TableHead>Stock Level</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredMedications.map((medication) => {
                      const stock = stockLevels[medication.id] || 0;
                      const { status, variant } = getStockStatus(stock);
                      
                      return (
                        <TableRow key={medication.id}>
                          <TableCell className="font-medium">{medication.name}</TableCell>
                          <TableCell>{medication.dosage || "N/A"}</TableCell>
                          <TableCell>
                            {medication.price ? `$${medication.price.toFixed(2)}` : "N/A"}
                          </TableCell>
                          <TableCell>
                            {stock} units
                            {stock < 10 && (
                              <AlertTriangle className="h-4 w-4 text-warning inline-block ml-2" />
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge variant={variant as any}>
                              {status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end space-x-2">
                              <Button 
                                variant="outline" 
                                size="sm" 
                                onClick={() => handleEdit(medication)}
                              >
                                <Edit2 className="h-4 w-4" />
                              </Button>
                              <Button 
                                variant="outline" 
                                size="sm" 
                                onClick={() => confirmDelete(medication)}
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
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Medication</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete {medicationToDelete?.name}? This action cannot be undone.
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
    </div>
  );
}
