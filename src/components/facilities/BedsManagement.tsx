import React from 'react';
import { supabase } from "@/integrations/supabase/client";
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
import { useToast } from "@/components/ui/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";

interface Bed {
  id: string;
  bed_number: string;
  ward_id: string;
  status: 'available' | 'occupied' | 'maintenance';
  wards?: {
    name: string;
  };
  created_at?: string;
  updated_at?: string;
  notes?: string;
}

interface Ward {
  id: string;
  name: string;
}

export function BedsManagement() {
  const [beds, setBeds] = React.useState<Bed[]>([]);
  const [wards, setWards] = React.useState<Ward[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);
  const [selectedBed, setSelectedBed] = React.useState<Bed | null>(null);
  const [formData, setFormData] = React.useState({
    bed_number: '',
    ward_id: '',
    status: 'available' as 'available' | 'occupied' | 'maintenance',
  });
  const { toast } = useToast();

  React.useEffect(() => {
    fetchBeds();
    fetchWards();
  }, []);

  const fetchWards = async () => {
    try {
      const { data, error } = await supabase
        .from('wards')
        .select('id, name')
        .order('name');

      if (error) throw error;
      setWards(data || []);
    } catch (error) {
      console.error('Error fetching wards:', error);
    }
  };

  const fetchBeds = async () => {
    try {
      const { data, error } = await supabase
        .from('beds')
        .select(`
          *,
          wards (
            name
          )
        `)
        .order('bed_number');

      if (error) throw error;
      
      // Add type assertion to ensure status is one of the allowed values
      const typedData = (data || []).map(bed => ({
        ...bed,
        status: bed.status as 'available' | 'occupied' | 'maintenance'
      }));
      
      setBeds(typedData);
    } catch (error) {
      console.error('Error fetching beds:', error);
      toast({
        title: "Error",
        description: "Failed to fetch beds",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate required fields
    if (!formData.bed_number.trim()) {
      toast({
        title: "Error",
        description: "Bed number is required",
        variant: "destructive",
      });
      return;
    }

    if (!formData.ward_id) {
      toast({
        title: "Error",
        description: "Please select a ward",
        variant: "destructive",
      });
      return;
    }

    try {
      if (selectedBed) {
        const { error } = await supabase
          .from('beds')
          .update({
            bed_number: formData.bed_number.trim(),
            ward_id: formData.ward_id,
            status: formData.status
          })
          .eq('id', selectedBed.id);
        if (error) throw error;
        toast({ title: "Success", description: "Bed updated successfully" });
      } else {
        const { error } = await supabase
          .from('beds')
          .insert([{
            bed_number: formData.bed_number.trim(),
            ward_id: formData.ward_id,
            status: formData.status
          }]);
        if (error) throw error;
        toast({ title: "Success", description: "Bed added successfully" });
      }
      setIsDialogOpen(false);
      setSelectedBed(null);
      setFormData({ bed_number: '', ward_id: '', status: 'available' });
      fetchBeds();
    } catch (error: any) {
      console.error('Error saving bed:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to save bed",
        variant: "destructive",
      });
    }
  };

  const handleEdit = (bed: Bed) => {
    setSelectedBed(bed);
    setFormData({
      bed_number: bed.bed_number,
      ward_id: bed.ward_id,
      status: bed.status,
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this bed?')) return;
    try {
      const { error } = await supabase
        .from('beds')
        .delete()
        .eq('id', id);
      if (error) throw error;
      toast({ title: "Success", description: "Bed deleted successfully" });
      fetchBeds();
    } catch (error) {
      console.error('Error deleting bed:', error);
      toast({
        title: "Error",
        description: "Failed to delete bed",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Beds Management</h2>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => {
              setSelectedBed(null);
              setFormData({ bed_number: '', ward_id: '', status: 'available' });
            }}>
              Add Bed
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{selectedBed ? 'Edit Bed' : 'Add New Bed'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="bed_number">Bed Number</Label>
                <Input
                  id="bed_number"
                  value={formData.bed_number}
                  onChange={(e) => setFormData({ ...formData, bed_number: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ward">Ward</Label>
                <Select
                  value={formData.ward_id}
                  onValueChange={(value) => setFormData({ ...formData, ward_id: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a ward" />
                  </SelectTrigger>
                  <SelectContent>
                    {wards.map((ward) => (
                      <SelectItem key={ward.id} value={ward.id}>
                        {ward.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select
                  value={formData.status}
                  onValueChange={(value: "available" | "occupied" | "maintenance") => {
                    setFormData({ ...formData, status: value })
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="available">Available</SelectItem>
                    <SelectItem value="occupied">Occupied</SelectItem>
                    <SelectItem value="maintenance">Maintenance</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">
                  {selectedBed ? 'Update' : 'Add'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="text-center py-4">Loading beds...</div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Bed Number</TableHead>
              <TableHead>Ward</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {beds.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center">
                  No beds found
                </TableCell>
              </TableRow>
            ) : (
              beds.map((bed) => (
                <TableRow key={bed.id}>
                  <TableCell>{bed.bed_number}</TableCell>
                  <TableCell>{(bed.wards as any)?.name || bed.ward_id}</TableCell>
                  <TableCell>
                    <span className={`capitalize ${
                      bed.status === 'available' ? 'text-green-600' :
                      bed.status === 'maintenance' ? 'text-yellow-600' :
                      'text-red-600'
                    }`}>
                      {bed.status}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => handleEdit(bed)}>
                        Edit
                      </Button>
                      <Button 
                        variant="destructive" 
                        size="sm" 
                        onClick={() => handleDelete(bed.id)}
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