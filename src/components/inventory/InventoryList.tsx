
import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { PharmacyRequestForm } from "@/components/pharmacy/PharmacyRequestForm";
import { AlertCircle, Check, ExternalLink, RefreshCcw, Search } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  AlertDialog, 
  AlertDialogAction, 
  AlertDialogCancel, 
  AlertDialogContent, 
  AlertDialogDescription, 
  AlertDialogFooter, 
  AlertDialogHeader, 
  AlertDialogTitle 
} from "@/components/ui/alert-dialog";

type InventoryItem = {
  id: string;
  item_name: string;
  category: string;
  quantity: number;
  unit: string;
  unit_cost: number | null;
  reorder_level: number;
  supplier: string | null;
  expiry_date: string | null;
  location: string | null;
  status: string;
  notes: string | null;
};

interface InventoryListProps {
  filter: "all" | "critical" | "categories" | "medication";
}

export const InventoryList = ({ filter }: InventoryListProps) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<InventoryItem | null>(null);
  const [requestItem, setRequestItem] = useState<InventoryItem | null>(null);
  
  const fetchInventoryItems = async () => {
    let query = supabase.from("inventory_items").select("*");
    
    // Apply filter based on component prop
    if (filter === "critical") {
      // Fixed: Replace supabase.raw with a proper SQL filter condition
      query = query.lte("quantity", supabase.rpc("fn_get_comparison_value", { ref_column: "reorder_level" }));
    }
    
    if (filter === "medication") {
      query = query.eq("category", "Medication");
    }
    
    const { data, error } = await query;
    
    if (error) {
      throw error;
    }
    
    return data as InventoryItem[];
  };
  
  const { data: inventoryItems, isLoading, error, refetch } = useQuery({
    queryKey: ["inventory", filter],
    queryFn: fetchInventoryItems
  });
  
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("inventory_items")
        .delete()
        .eq("id", id);
      
      if (error) throw error;
      return true;
    },
    onSuccess: () => {
      toast.success("Item deleted successfully");
      refetch();
      setIsDeleteDialogOpen(false);
    },
    onError: (error) => {
      console.error("Error deleting item:", error);
      toast.error("Failed to delete item");
    }
  });
  
  // Handle deletion
  const handleDelete = () => {
    if (itemToDelete) {
      deleteMutation.mutate(itemToDelete.id);
    }
  };
  
  // Calculate filtered items
  let filteredItems = inventoryItems || [];
  
  // Filter by search term
  if (searchTerm) {
    filteredItems = filteredItems.filter(item => 
      item.item_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.category.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }
  
  // Filter by selected category
  if (selectedCategory !== "all") {
    filteredItems = filteredItems.filter(item => item.category === selectedCategory);
  }
  
  // Get unique categories for the filter dropdown
  const categories = inventoryItems 
    ? [...new Set(inventoryItems.map(item => item.category))].sort() 
    : [];
  
  const getCategoryColor = (category: string) => {
    switch (category.toLowerCase()) {
      case "equipment":
        return "bg-blue-500/10 text-blue-500";
      case "supplies":
        return "bg-green-500/10 text-green-500";
      case "medication":
        return "bg-purple-500/10 text-purple-500";
      default:
        return "bg-gray-500/10 text-gray-500";
    }
  };
  
  const getStockStatus = (item: InventoryItem) => {
    if (item.quantity <= 0) {
      return <Badge variant="outline" className="bg-red-500/10 text-red-500">Out of stock</Badge>;
    }
    if (item.quantity <= item.reorder_level) {
      return <Badge variant="outline" className="bg-amber-500/10 text-amber-500">Low stock</Badge>;
    }
    return <Badge variant="outline" className="bg-green-500/10 text-green-500">In stock</Badge>;
  };

  if (isLoading) {
    return (
      <div className="text-center py-10">
        <RefreshCcw className="mx-auto h-8 w-8 animate-spin text-primary" />
        <p className="mt-2 text-sm text-muted-foreground">Loading inventory...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-10 text-red-500">
        <AlertCircle className="mx-auto h-8 w-8" />
        <p className="mt-2">Error loading inventory data</p>
        <Button variant="outline" className="mt-2" onClick={() => refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {requestItem ? (
        <PharmacyRequestForm 
          itemId={requestItem.id}
          itemName={requestItem.item_name}
          onCancel={() => setRequestItem(null)}
        />
      ) : (
        <>
          <div className="flex flex-wrap gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search items..."
                className="pl-8"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map(category => (
                  <SelectItem key={category} value={category}>{category}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Button variant="outline" size="icon" onClick={() => refetch()}>
              <RefreshCcw className="h-4 w-4" />
            </Button>
          </div>
          
          {filteredItems.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-muted-foreground">No items found</p>
            </div>
          ) : (
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Item Name</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Quantity</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Supplier</TableHead>
                      <TableHead>Expiry Date</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredItems.map(item => (
                      <TableRow key={item.id}>
                        <TableCell className="font-medium">{item.item_name}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={getCategoryColor(item.category)}>
                            {item.category}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {item.quantity} {item.unit}
                        </TableCell>
                        <TableCell>{getStockStatus(item)}</TableCell>
                        <TableCell>{item.location || "—"}</TableCell>
                        <TableCell>{item.supplier || "—"}</TableCell>
                        <TableCell>
                          {item.expiry_date 
                            ? new Date(item.expiry_date).toLocaleDateString() 
                            : "—"
                          }
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end space-x-2">
                            {item.category === "Medication" && (
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => setRequestItem(item)}
                              >
                                <ExternalLink className="h-4 w-4 mr-1" />
                                Request
                              </Button>
                            )}
                            <Button 
                              variant="destructive" 
                              size="sm"
                              onClick={() => {
                                setItemToDelete(item);
                                setIsDeleteDialogOpen(true);
                              }}
                            >
                              Delete
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
          
          <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will permanently delete the item from inventory.
                  This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleDelete}>Delete</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      )}
    </div>
  );
};
