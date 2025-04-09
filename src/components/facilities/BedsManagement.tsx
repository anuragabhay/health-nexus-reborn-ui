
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';

interface Bed {
  id: string;
  bed_number: string;
  ward_id: string;
  status: string;
  notes: string | null;
  created_at?: string;
  updated_at?: string;
}

interface Ward {
  id: string;
  name: string;
}

export function BedsManagement() {
  const [beds, setBeds] = useState<Bed[]>([]);
  const [wards, setWards] = useState<Ward[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedBed, setSelectedBed] = useState<Bed | null>(null);
  const [wardNames, setWardNames] = useState<Record<string, string>>({});
  const [formData, setFormData] = useState({
    bed_number: '',
    ward_id: '',
    status: 'available',
    notes: ''
  });
  const { toast } = useToast();

  useEffect(() => {
    fetchBedsAndWards();
  }, []);

  const fetchBedsAndWards = async () => {
    setIsLoading(true);
    try {
      // Fetch wards first
      const { data: wardsData, error: wardsError } = await supabase
        .from('wards')
        .select('id, name')
        .order('name');

      if (wardsError) throw wardsError;
      
      setWards(wardsData || []);
      
      // Create a lookup object for ward names
      const wardNameMap: Record<string, string> = {};
      wardsData?.forEach(ward => {
        wardNameMap[ward.id] = ward.name;
      });
      setWardNames(wardNameMap);
      
      // Fetch beds
      const { data: bedsData, error: bedsError } = await supabase
        .from('beds')
        .select('*')
        .order('ward_id, bed_number');

      if (bedsError) throw bedsError;
      setBeds(bedsData || []);
      
    } catch (error: any) {
      console.error('Error fetching data:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to fetch data",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.bed_number.trim() || !formData.ward_id || !formData.status) {
      toast({
        title: "Error",
        description: "Bed number, ward, and status are required",
        variant: "destructive",
      });
      return;
    }

    try {
      const bedData = {
        bed_number: formData.bed_number.trim(),
        ward_id: formData.ward_id,
        status: formData.status,
        notes: formData.notes.trim() || null
      };

      if (selectedBed) {
        const { error } = await supabase
          .from('beds')
          .update(bedData)
          .eq('id', selectedBed.id);

        if (error) throw error;
        toast({ title: "Success", description: "Bed updated successfully" });
      } else {
        const { error } = await supabase
          .from('beds')
          .insert([bedData]);

        if (error) throw error;
        toast({ title: "Success", description: "Bed added successfully" });
      }
      
      setIsDialogOpen(false);
      setSelectedBed(null);
      setFormData({
        bed_number: '',
        ward_id: '',
        status: 'available',
        notes: ''
      });
      fetchBedsAndWards();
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
      notes: bed.notes || ''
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
      fetchBedsAndWards();
    } catch (error: any) {
      console.error('Error deleting bed:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to delete bed",
        variant: "destructive",
      });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status.toLowerCase()) {
      case 'available':
        return <Badge variant="outline">Available</Badge>;
      case 'occupied':
        return <Badge>Occupied</Badge>;
      case 'maintenance':
        return <Badge variant="destructive">Maintenance</Badge>;
      case 'reserved':
        return <Badge variant="secondary">Reserved</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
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
              setFormData({
                bed_number: '',
                ward_id: '',
                status: 'available',
                notes: ''
              });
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
                  onValueChange={(value) => setFormData({ ...formData, status: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="available">Available</SelectItem>
                    <SelectItem value="occupied">Occupied</SelectItem>
                    <SelectItem value="maintenance">Maintenance</SelectItem>
                    <SelectItem value="reserved">Reserved</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Optional notes about this bed"
                />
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
              <TableHead>Notes</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {beds.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center">
                  No beds found
                </TableCell>
              </TableRow>
            ) : (
              beds.map((bed) => (
                <TableRow key={bed.id}>
                  <TableCell>{bed.bed_number}</TableCell>
                  <TableCell>{wardNames[bed.ward_id] || 'Unknown Ward'}</TableCell>
                  <TableCell>{getStatusBadge(bed.status)}</TableCell>
                  <TableCell>{bed.notes || '-'}</TableCell>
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
