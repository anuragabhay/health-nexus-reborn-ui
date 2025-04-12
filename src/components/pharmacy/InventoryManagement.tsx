import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { PlusCircle, Edit2, Trash2, RefreshCcw, AlertCircle } from "lucide-react";
import { MedicationForm } from "./MedicationForm";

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
  const [isAdding, setIsAdding] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedMedication, setSelectedMedication] = useState<Medication | null>(null);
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
          (medication.description?.toLowerCase().includes(searchTerm.toLowerCase()) || false)
        );
      }

      setFilteredMedications(filtered);
    }
  }, [medications, searchTerm]);

  const fetchMedications = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('medications')
        .select('*')
        .order('name');

      if (error) {
        throw error;
      }

      setMedications(data || []);
      setFilteredMedications(data || []);
    } catch (error) {
      console.error('Error fetching medications:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Could not fetch medications. Please try again later.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (medication: Medication) => {
    setSelectedMedication(medication);
    setIsEditing(true);
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase
        .from('medications')
        .delete()
        .eq('id', id);

      if (error) {
        throw error;
      }

      setMedications(medications.filter(medication => medication.id !== id));
      toast({
        title: "Medication Deleted",
        description: "Medication has been removed successfully."
      });
    } catch (error) {
      console.error('Error deleting medication:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Could not delete medication. Please try again later."
      });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Medication Inventory</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Input
              type="search"
              placeholder="Search medications..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <Button onClick={() => setIsAdding(true)} disabled={isAdding || isEditing}>
              <PlusCircle className="mr-2 h-4 w-4" />
              Add Medication
            </Button>
          </div>

          {isAdding || isEditing ? (
            <MedicationForm
              medication={selectedMedication}
              onCancel={() => {
                setIsAdding(false);
                setIsEditing(false);
                setSelectedMedication(null);
              }}
              onSuccess={() => {
                setIsAdding(false);
                setIsEditing(false);
                setSelectedMedication(null);
                fetchMedications();
              }}
            />
          ) : (
            <>
              {isLoading ? (
                <div className="text-center py-8">
                  <RefreshCcw className="animate-spin h-8 w-8 mx-auto text-primary" />
                  <p className="mt-2 text-muted-foreground">Loading medications...</p>
                </div>
              ) : filteredMedications.length === 0 ? (
                <div className="text-center py-8">
                  <AlertCircle className="h-8 w-8 mx-auto text-yellow-500" />
                  <p className="mt-2 text-muted-foreground">No medications found. Add a new medication or adjust your search.</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Dosage</TableHead>
                      <TableHead>Price</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredMedications.map((medication) => (
                      <TableRow key={medication.id}>
                        <TableCell className="font-medium">{medication.name}</TableCell>
                        <TableCell>{medication.description || "N/A"}</TableCell>
                        <TableCell>{medication.dosage || "N/A"}</TableCell>
                        <TableCell>{medication.price ? `$${medication.price.toFixed(2)}` : "N/A"}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end space-x-2">
                            <Button variant="outline" size="sm" onClick={() => handleEdit(medication)}>
                              <Edit2 className="h-4 w-4" />
                            </Button>
                            <Button variant="outline" size="sm" onClick={() => handleDelete(medication.id)} className="text-destructive">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
