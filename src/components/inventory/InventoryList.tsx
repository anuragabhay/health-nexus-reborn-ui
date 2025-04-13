
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Edit2, Trash2, RefreshCcw, AlertCircle, ShoppingCart } from "lucide-react";
import { InventoryForm } from "./InventoryForm";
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
import { format } from "date-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useForm } from "react-hook-form";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

interface InventoryItem {
  id: string;
  item_name: string;
  category: string;
  quantity: number;
  unit: string;
  unit_cost: number | null;
  reorder_level: number | null;
  supplier: string | null;
  location: string | null;
  expiry_date: string | null;
  status: string;
  notes: string | null;
}

interface InventoryListProps {
  filter: "all" | "critical" | "categories";
}

export function InventoryList({ filter }: InventoryListProps) {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [filteredItems, setFilteredItems] = useState<InventoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [categories, setCategories] = useState<string[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [currentItem, setCurrentItem] = useState<InventoryItem | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<InventoryItem | null>(null);
  const [isRequestDialogOpen, setIsRequestDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const queryClient = useQueryClient();

  const { toast } = useToast();

  const requestForm = useForm({
    defaultValues: {
      quantity_requested: 1,
      notes: "",
    },
  });

  useEffect(() => {
    fetchInventoryItems();
  }, []);

  useEffect(() => {
    if (items.length > 0) {
      // Extract unique categories
      const uniqueCategories = [...new Set(items.map(item => item.category))];
      setCategories(uniqueCategories);
      
      // Apply filters
      let filtered = [...items];
      
      if (filter === "critical") {
        filtered = filtered.filter(item => 
          item.quantity <= (item.reorder_level || 10)
        );
      }
      
      if (searchTerm) {
        filtered = filtered.filter(item => 
          item.item_name.toLowerCase().includes(searchTerm.toLowerCase()) || 
          item.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
          item.supplier?.toLowerCase().includes(searchTerm.toLowerCase())
        );
      }
      
      if (categoryFilter && categoryFilter !== "all-categories") {
        filtered = filtered.filter(item => item.category === categoryFilter);
      }
      
      if (statusFilter && statusFilter !== "all-statuses") {
        filtered = filtered.filter(item => item.status === statusFilter);
      }
      
      setFilteredItems(filtered);
    }
  }, [items, searchTerm, categoryFilter, statusFilter, filter]);

  const fetchInventoryItems = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('inventory_items')
        .select('*')
        .order('category');

      if (error) {
        throw error;
      }

      setItems(data || []);
      setFilteredItems(data || []);
    } catch (error) {
      console.error('Error fetching inventory items:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Could not fetch inventory items. Please try again later.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (item: InventoryItem) => {
    setCurrentItem(item);
    setIsEditing(true);
  };

  const handleDelete = async () => {
    if (!itemToDelete) return;
    
    try {
      const { error } = await supabase
        .from('inventory_items')
        .delete()
        .eq('id', itemToDelete.id);

      if (error) {
        throw error;
      }

      setItems(items.filter(item => item.id !== itemToDelete.id));
      toast({
        title: "Item Deleted",
        description: `${itemToDelete.item_name} has been removed from inventory.`
      });
    } catch (error) {
      console.error('Error deleting inventory item:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Could not delete inventory item. Please try again later."
      });
    } finally {
      setIsDeleteDialogOpen(false);
      setItemToDelete(null);
    }
  };

  const confirmDelete = (item: InventoryItem) => {
    setItemToDelete(item);
    setIsDeleteDialogOpen(true);
  };

  const handleRequestItem = (item: InventoryItem) => {
    setSelectedItem(item);
    setIsRequestDialogOpen(true);
    requestForm.reset({
      quantity_requested: 1,
      notes: ""
    });
  };

  const onSubmitRequest = async (data: any) => {
    if (!selectedItem) return;
    
    try {
      // Try to use the RPC function first
      try {
        const { error } = await supabase
          .rpc('create_inventory_request', {
            p_item_id: selectedItem.id,
            p_quantity: data.quantity_requested,
            p_notes: data.notes
          });
        
        if (error) {
          throw error;
        }
      } catch (rpcError) {
        console.error("Error using RPC function:", rpcError);
        
        // Fallback if the RPC function doesn't exist
        const { error } = await supabase
          .from('inventory_items')
          .update({
            notes: `Requested: ${data.quantity_requested} units. Notes: ${data.notes || 'None'}`,
            status: "requested"
          })
          .eq('id', selectedItem.id);
        
        if (error) throw error;
      }
      
      toast({
        title: "Request Submitted",
        description: `Request for ${selectedItem.item_name} has been submitted.`
      });
      
      // Refresh any related queries
      if (queryClient) {
        queryClient.invalidateQueries({ queryKey: ["pharmacy-inventory-requests"] });
        queryClient.invalidateQueries({ queryKey: ["main-inventory-medications"] });
      }
      
      setIsRequestDialogOpen(false);
      fetchInventoryItems(); // Refresh the inventory list
    } catch (error) {
      console.error("Error creating inventory request:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Could not submit inventory request. Please try again later."
      });
    }
  };

  const getStockStatus = (quantity: number, reorderLevel: number | null) => {
    const level = reorderLevel || 10;
    if (quantity <= 0) return "Out of Stock";
    if (quantity <= level) return "Low Stock";
    return "In Stock";
  };

  const getStatusBadgeVariant = (status: string): "default" | "destructive" | "outline" | "secondary" => {
    switch (status) {
      case "in-stock":
        return "secondary";
      case "low-stock":
        return "outline";
      case "out-of-stock":
        return "destructive";
      default:
        return "secondary";
    }
  };

  // Determine if the category is "Medication" for pharmacy-related items
  const isPharmacyItem = (category: string) => {
    return category === "Medication";
  };

  return (
    <div className="space-y-4">
      {!isEditing ? (
        <>
          <div className="flex flex-col space-y-4 md:flex-row md:space-y-0 md:space-x-4">
            <Input
              placeholder="Search items..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="md:w-1/3"
            />
            
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="md:w-1/3">
                <SelectValue placeholder="Filter by Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all-categories">All Categories</SelectItem>
                {categories.map(category => (
                  <SelectItem key={category} value={category}>{category}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="md:w-1/3">
                <SelectValue placeholder="Filter by Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all-statuses">All Statuses</SelectItem>
                <SelectItem value="in-stock">In Stock</SelectItem>
                <SelectItem value="low-stock">Low Stock</SelectItem>
                <SelectItem value="out-of-stock">Out of Stock</SelectItem>
              </SelectContent>
            </Select>

            <Button variant="outline" onClick={fetchInventoryItems} className="md:w-auto">
              <RefreshCcw className="mr-2 h-4 w-4" /> Refresh
            </Button>
          </div>

          {isLoading ? (
            <div className="text-center py-8">
              <RefreshCcw className="animate-spin h-8 w-8 mx-auto text-primary" />
              <p className="mt-2 text-muted-foreground">Loading inventory items...</p>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">No inventory items found. Add a new item or adjust your filters.</p>
            </div>
          ) : (
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Item Name</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Quantity</TableHead>
                    <TableHead>Unit</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Supplier</TableHead>
                    <TableHead>Expiry Date</TableHead>
                    <TableHead>Unit Cost</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredItems.map((item) => {
                    const stockStatus = getStockStatus(item.quantity, item.reorder_level);
                    const badgeVariant = getStatusBadgeVariant(item.status);
                    const isPharma = isPharmacyItem(item.category);
                    
                    return (
                      <TableRow key={item.id}>
                        <TableCell className="font-medium">
                          {item.item_name}
                          {isPharma && (
                            <Badge className="ml-2 bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300">
                              Pharmacy
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{item.category}</Badge>
                        </TableCell>
                        <TableCell className="font-medium">
                          {item.quantity} {item.unit}
                        </TableCell>
                        <TableCell>{item.unit}</TableCell>
                        <TableCell>
                          <Badge variant={badgeVariant}>
                            {stockStatus}
                          </Badge>
                        </TableCell>
                        <TableCell>{item.supplier || "N/A"}</TableCell>
                        <TableCell>
                          {item.expiry_date ? format(new Date(item.expiry_date), "MMM d, yyyy") : "N/A"}
                        </TableCell>
                        <TableCell>
                          {item.unit_cost ? `$${item.unit_cost.toFixed(2)}` : "N/A"}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end space-x-2">
                            <Button variant="outline" size="sm" onClick={() => handleEdit(item)}>
                              <Edit2 className="h-4 w-4" />
                            </Button>
                            {isPharma && (
                              <Button variant="outline" size="sm" onClick={() => handleRequestItem(item)}>
                                <ShoppingCart className="h-4 w-4 text-blue-500" />
                              </Button>
                            )}
                            <Button variant="outline" size="sm" onClick={() => confirmDelete(item)}>
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </Card>
          )}
        </>
      ) : (
        <InventoryForm 
          item={currentItem} 
          onCancel={() => {
            setIsEditing(false);
            setCurrentItem(null);
          }}
          onSuccess={() => {
            setIsEditing(false);
            setCurrentItem(null);
            fetchInventoryItems();
          }}
        />
      )}

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete {itemToDelete?.item_name} from inventory.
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

      {/* Request Item Dialog */}
      <Dialog open={isRequestDialogOpen} onOpenChange={setIsRequestDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Request Item for Pharmacy</DialogTitle>
          </DialogHeader>
          <Form {...requestForm}>
            <form onSubmit={requestForm.handleSubmit(onSubmitRequest)} className="space-y-6">
              <div className="flex items-center space-x-4 p-4 bg-muted rounded-md">
                <div className="flex-1">
                  <p className="font-medium">{selectedItem?.item_name}</p>
                  <p className="text-sm text-muted-foreground">Current quantity: {selectedItem?.quantity} {selectedItem?.unit}</p>
                </div>
              </div>

              <FormField
                control={requestForm.control}
                name="quantity_requested"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Quantity</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        min="1" 
                        {...field} 
                        onChange={(e) => field.onChange(parseInt(e.target.value))} 
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={requestForm.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes</FormLabel>
                    <FormControl>
                      <Textarea {...field} placeholder="Reason for request or any special instructions" />
                    </FormControl>
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsRequestDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">
                  Submit Request
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
