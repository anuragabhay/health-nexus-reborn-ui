
import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { OtherFacilityForm } from './OtherFacilityForm';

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
  const { toast } = useToast();

  useEffect(() => {
    fetchFacilities();
  }, []);

  const fetchFacilities = async () => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from('other_facilities')
        .select('*')
        .order('type, name');

      if (error) throw error;
      setFacilities(data || []);
    } catch (error: any) {
      console.error('Error fetching facilities:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to fetch facilities",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this facility?')) return;

    try {
      const { error } = await supabase
        .from('other_facilities')
        .delete()
        .eq('id', id);

      if (error) throw error;
      
      toast({
        title: "Facility Deleted",
        description: "The facility has been successfully deleted.",
      });
      
      fetchFacilities();
    } catch (error: any) {
      console.error('Error deleting facility:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to delete facility",
        variant: "destructive",
      });
    }
  };

  const handleEdit = (facility: OtherFacility) => {
    setCurrentFacility(facility);
    setIsEditingFacility(true);
  };

  const handleSuccess = () => {
    setIsAddingFacility(false);
    setIsEditingFacility(false);
    setCurrentFacility(null);
    fetchFacilities();
  };

  const getStatusBadge = (status: string) => {
    switch (status.toLowerCase()) {
      case 'available':
        return <Badge className="bg-green-500 hover:bg-green-600">Available</Badge>;
      case 'in-use':
        return <Badge>In Use</Badge>;
      case 'maintenance':
        return <Badge variant="destructive">Maintenance</Badge>;
      case 'reserved':
        return <Badge variant="secondary">Reserved</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (isAddingFacility || isEditingFacility) {
    return (
      <OtherFacilityForm 
        facility={currentFacility}
        onCancel={() => {
          setIsAddingFacility(false);
          setIsEditingFacility(false);
          setCurrentFacility(null);
        }}
        onSuccess={handleSuccess}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Other Facilities</h2>
        <Button onClick={() => setIsAddingFacility(true)}>
          Add Facility
        </Button>
      </div>

      {isLoading ? (
        <div className="text-center py-8">Loading facilities...</div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>Capacity</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {facilities.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-4">
                  No facilities found. Add your first facility.
                </TableCell>
              </TableRow>
            ) : (
              facilities.map((facility) => (
                <TableRow key={facility.id}>
                  <TableCell className="font-medium">{facility.name}</TableCell>
                  <TableCell>{facility.type}</TableCell>
                  <TableCell>{facility.location || '-'}</TableCell>
                  <TableCell>{facility.capacity || '-'}</TableCell>
                  <TableCell>{getStatusBadge(facility.status)}</TableCell>
                  <TableCell>
                    <div className="flex space-x-2">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => handleEdit(facility)}
                      >
                        Edit
                      </Button>
                      <Button 
                        variant="destructive" 
                        size="sm"
                        onClick={() => handleDelete(facility.id)}
                      >
                        Delete
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
