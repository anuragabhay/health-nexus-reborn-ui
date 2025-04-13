import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface InventoryFormProps {
  onCancel: () => void;
  onSuccess: () => void;
  initialCategory?: string;
}

export const InventoryForm = ({ onCancel, onSuccess, initialCategory = "" }: InventoryFormProps) => {
  // Initialize state with initialCategory if provided
  const [formData, setFormData] = useState({
    item_name: "",
    category: initialCategory || "",
    quantity: 0,
    unit: "",
    unit_cost: 0,
    reorder_level: 10,
    supplier: "",
    expiry_date: "",
    location: "",
    notes: ""
  });
  
  const queryClient = useQueryClient();
  
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };
  
  const handleSelectChange = (name: string, value: string) => {
    setFormData(prev => ({ ...prev, [name]: value }));
  };
  
  const createItemMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase
        .from("inventory_items")
        .insert([{
          item_name: formData.item_name,
          category: formData.category,
          quantity: formData.quantity,
          unit: formData.unit,
          unit_cost: formData.unit_cost || null,
          reorder_level: formData.reorder_level,
          supplier: formData.supplier || null,
          expiry_date: formData.expiry_date || null,
          location: formData.location || null,
          notes: formData.notes || null
        }])
        .select();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast.success("Inventory item added successfully");
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      onSuccess();
    },
    onError: (error) => {
      console.error("Error creating inventory item:", error);
      toast.error("Failed to add inventory item");
    }
  });
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.item_name || !formData.category || !formData.unit) {
      toast.error("Please fill all required fields");
      return;
    }
    
    createItemMutation.mutate();
  };
  
  return (
    <Card>
      <CardHeader>
        <CardTitle>Add Inventory Item</CardTitle>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="item_name">Item Name*</Label>
              <Input
                id="item_name"
                name="item_name"
                value={formData.item_name}
                onChange={handleChange}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="category">Category*</Label>
              <Select 
                value={formData.category} 
                onValueChange={(value) => handleSelectChange("category", value)}
              >
                <SelectTrigger id="category">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Equipment">Equipment</SelectItem>
                  <SelectItem value="Supplies">Supplies</SelectItem>
                  <SelectItem value="Medication">Medication</SelectItem>
                  <SelectItem value="Office">Office</SelectItem>
                  <SelectItem value="Misc">Miscellaneous</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="quantity">Quantity*</Label>
              <Input
                id="quantity"
                name="quantity"
                type="number"
                min="0"
                value={formData.quantity.toString()}
                onChange={handleChange}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="unit">Unit*</Label>
              <Select 
                value={formData.unit} 
                onValueChange={(value) => handleSelectChange("unit", value)}
              >
                <SelectTrigger id="unit">
                  <SelectValue placeholder="Select unit" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="piece">Piece</SelectItem>
                  <SelectItem value="box">Box</SelectItem>
                  <SelectItem value="pack">Pack</SelectItem>
                  <SelectItem value="bottle">Bottle</SelectItem>
                  <SelectItem value="case">Case</SelectItem>
                  <SelectItem value="unit">Unit</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="reorder_level">Reorder Level</Label>
              <Input
                id="reorder_level"
                name="reorder_level"
                type="number"
                min="0"
                value={formData.reorder_level.toString()}
                onChange={handleChange}
              />
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="unit_cost">Unit Cost</Label>
              <Input
                id="unit_cost"
                name="unit_cost"
                type="number"
                min="0"
                step="0.01"
                value={formData.unit_cost.toString()}
                onChange={handleChange}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="supplier">Supplier</Label>
              <Input
                id="supplier"
                name="supplier"
                value={formData.supplier}
                onChange={handleChange}
              />
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="expiry_date">Expiry Date</Label>
              <Input
                id="expiry_date"
                name="expiry_date"
                type="date"
                value={formData.expiry_date}
                onChange={handleChange}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="location">Storage Location</Label>
              <Input
                id="location"
                name="location"
                value={formData.location}
                onChange={handleChange}
              />
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              name="notes"
              value={formData.notes}
              onChange={handleChange}
              placeholder="Additional information about the item"
            />
          </div>
        </CardContent>
        <CardFooter className="flex justify-between">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={createItemMutation.isPending}>
            {createItemMutation.isPending ? "Adding..." : "Add Item"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
};
