
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Edit2, Trash2, RefreshCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { OtherFacilityForm } from "./OtherFacilityForm";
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

interface OtherFacility {
  id: string;
  name: string;
  type: string;
  location: string | null;
  capacity: number | null;
  status: string;
  description: string | null;
}

export function OtherFacilities() {
  const [facilities, setFacilities] = useState<OtherFacility[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddingFacility, setIsAddingFacility] = useState(false);
  const [isEditingFacility, setIsEditingFacility] = useState(false);
  const [currentFacility, setCurrentFacility] = useState<OtherFacility | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [facilityToDelete, setFacilityToDelete] = useState<OtherFacility | null>(null);

  const { toast } = useToast();

  useEffect(() => {
    fetchFacilities();
  }, []);

  const fetchFacilities = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('other_facilities')
        .select('*')
        .order('type', { ascending: true });

      if (error) throw error;

      setFacilities(data || []);
    } catch (error) {
      console.error("Error fetching facilities:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load facilities. Please try again."
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (facility: OtherFacility) => {
    setCurrentFacility(facility);
    setIsEditingFacility(true);
  };

  const confirmDelete = (facility: OtherFacility) => {
    setFacilityToDelete(facility);
    setIsDeleteDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!facilityToDelete) return;

    try {
      const { error } = await supabase
        .from('other_facilities')
        .delete()
        .eq('id', facilityToDelete.id);

      if (error) throw error;

      setFacilities(facilities.filter(w => w.id !== facilityToDelete.id));
      toast({
        title: "Facility Deleted",
        description: `${facilityToDelete.name} has been removed.`
      });
    } catch (error) {
      console.error("Error deleting facility:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to delete facility. Please try again."
      });
    } finally {
      setIsDeleteDialogOpen(false);
      setFacilityToDelete(null);
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status.toLowerCase()) {
      case 'available': return 'success';
      case 'occupied': return 'warning';
      case 'maintenance': return 'destructive';
      default: return 'secondary';
    }
  };

  const handleFacilitySuccess = () => {
    setIsAddingFacility(false);
    setIsEditingFacility(false);
    setCurrentFacility(null);
    fetchFacilities();
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <div>
            <CardTitle>Other Facilities</CardTitle>
            <CardDescription>
              Manage additional hospital facilities like operating rooms, conference rooms, etc.
            </CardDescription>
          </div>
          <Button onClick={() => setIsAddingFacility(true)} disabled={isAddingFacility || isEditingFacility}>
            <Plus className="mr-2 h-4 w-4" /> Add New Facility
          </Button>
        </CardHeader>
        <CardContent>
          {isAddingFacility || isEditingFacility ? (
            <OtherFacilityForm 
              facility={isEditingFacility ? currentFacility : null} 
              onCancel={() => {
                setIsAddingFacility(false);
                setIsEditingFacility(false);
                setCurrentFacility(null);
              }} 
              onSuccess={handleFacilitySuccess}
            />
          ) : isLoading ? (
            <div className="flex justify-center items-center h-40">
              <RefreshCcw className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : facilities.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-muted-foreground">No facilities found. Add your first facility to get started.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Capacity</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {facilities.map(facility => (
                  <TableRow key={facility.id}>
                    <TableCell className="font-medium">{facility.name}</TableCell>
                    <TableCell>{facility.type}</TableCell>
                    <TableCell>{facility.location || 'N/A'}</TableCell>
                    <TableCell>{facility.capacity !== null ? facility.capacity : 'N/A'}</TableCell>
                    <TableCell>
                      <Badge variant={getStatusBadgeVariant(facility.status)}>
                        {facility.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end space-x-2">
                        <Button variant="outline" size="sm" onClick={() => handleEdit(facility)}>
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => confirmDelete(facility)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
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

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the {facilityToDelete?.name} facility.
              This action cannot be undone.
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
