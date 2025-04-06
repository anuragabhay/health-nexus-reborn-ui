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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface Ward {
  id: string;
  name: string;
  capacity: number;
  description: string | null;
  created_at?: string;
  updated_at?: string;
}

export function WardsManagement() {
  const [wards, setWards] = React.useState<Ward[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);
  const [selectedWard, setSelectedWard] = React.useState<Ward | null>(null);
  const [formData, setFormData] = React.useState({
    name: '',
    capacity: '',
    description: ''
  });
  const { toast } = useToast();

  React.useEffect(() => {
    fetchWards();
  }, []);

  const fetchWards = async () => {
    try {
      const { data, error } = await supabase
        .from('wards')
        .select('*')
        .order('name');

      if (error) throw error;
      setWards(data || []);
    } catch (error) {
      console.error('Error fetching wards:', error);
      toast({
        title: "Error",
        description: "Failed to fetch wards",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim() || !formData.capacity) {
      toast({
        title: "Error",
        description: "Name and capacity are required",
        variant: "destructive",
      });
      return;
    }

    try {
      const wardData = {
        name: formData.name.trim(),
        capacity: parseInt(formData.capacity),
        description: formData.description.trim() || null
      };

      if (selectedWard) {
        const { error } = await supabase
          .from('wards')
          .update(wardData)
          .eq('id', selectedWard.id);

        if (error) throw error;
        toast({ title: "Success", description: "Ward updated successfully" });
      } else {
        const { error } = await supabase
          .from('wards')
          .insert([wardData]);

        if (error) throw error;
        toast({ title: "Success", description: "Ward added successfully" });
      }
      
      setIsDialogOpen(false);
      setSelectedWard(null);
      setFormData({ name: '', capacity: '', description: '' });
      fetchWards();
    } catch (error: any) {
      console.error('Error saving ward:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to save ward",
        variant: "destructive",
      });
    }
  };

  const handleEdit = (ward: Ward) => {
    setSelectedWard(ward);
    setFormData({
      name: ward.name,
      capacity: ward.capacity.toString(),
      description: ward.description || ''
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this ward?')) return;

    try {
      const { error } = await supabase
        .from('wards')
        .delete()
        .eq('id', id);

      if (error) throw error;
      toast({ title: "Success", description: "Ward deleted successfully" });
      fetchWards();
    } catch (error: any) {
      console.error('Error deleting ward:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to delete ward",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Wards Management</h2>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => {
              setSelectedWard(null);
              setFormData({ name: '', capacity: '', description: '' });
            }}>
              Add Ward
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{selectedWard ? 'Edit Ward' : 'Add New Ward'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Ward Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="capacity">Capacity</Label>
                <Input
                  id="capacity"
                  type="number"
                  value={formData.capacity}
                  onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Optional ward description"
                />
              </div>
              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">
                  {selectedWard ? 'Update' : 'Add'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="text-center py-4">Loading wards...</div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Capacity</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {wards.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center">
                  No wards found
                </TableCell>
              </TableRow>
            ) : (
              wards.map((ward) => (
                <TableRow key={ward.id}>
                  <TableCell>{ward.name}</TableCell>
                  <TableCell>{ward.capacity}</TableCell>
                  <TableCell>{ward.description || '-'}</TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => handleEdit(ward)}>
                        Edit
                      </Button>
                      <Button 
                        variant="destructive" 
                        size="sm" 
                        onClick={() => handleDelete(ward.id)}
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