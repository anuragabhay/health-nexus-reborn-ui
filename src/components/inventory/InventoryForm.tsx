import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Define the form schema with Zod for validation
const inventoryItemSchema = z.object({
  item_name: z.string().min(1, "Item name is required"),
  category: z.string().min(1, "Category is required"),
  quantity: z.coerce.number().int().min(0, "Quantity must be a valid number"),
  unit: z.string().min(1, "Unit is required"),
  unit_cost: z.coerce.number().min(0, "Unit cost must be a valid number").optional().nullable(),
  reorder_level: z.coerce.number().int().min(0, "Reorder level must be a valid number").optional().nullable(),
  supplier: z.string().optional().nullable(),
  location: z.string().optional().nullable(),
  expiry_date: z.date().optional().nullable(),
  status: z.string().default("in-stock"),
  notes: z.string().optional().nullable(),
});

// Define categories for dropdown options
const categories = [
  "Medical Supplies",
  "Laboratory Supplies",
  "Office Supplies",
  "Cleaning Supplies",
  "Equipment",
  "Electronics",
  "Furniture",
  "Linens",
  "Personal Protective Equipment",
  "Surgical Supplies",
  "Other"
];

// Define units for dropdown options
const units = [
  "Each",
  "Pack",
  "Box",
  "Carton",
  "Case",
  "Bottle",
  "Vial",
  "Bag",
  "Roll",
  "Pair",
  "Set",
  "Kit",
  "Gram",
  "Kilogram",
  "Liter",
  "Milliliter"
];

type InventoryItemFormValues = z.infer<typeof inventoryItemSchema>;

interface InventoryFormProps {
  item?: {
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
  } | null;
  onCancel: () => void;
  onSuccess: () => void;
}

export function InventoryForm({ item, onCancel, onSuccess }: InventoryFormProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Parse the expiry date from string to Date or null
  const parseExpiryDate = () => {
    if (!item?.expiry_date) return undefined;
    const date = new Date(item.expiry_date);
    return isNaN(date.getTime()) ? undefined : date;
  };
  
  // Initialize form with default values or existing item data
  const form = useForm<InventoryItemFormValues>({
    resolver: zodResolver(inventoryItemSchema),
    defaultValues: {
      item_name: item?.item_name || "",
      category: item?.category || "",
      quantity: item?.quantity || 0,
      unit: item?.unit || "",
      unit_cost: item?.unit_cost || undefined,
      reorder_level: item?.reorder_level || 10,
      supplier: item?.supplier || "",
      location: item?.location || "",
      expiry_date: parseExpiryDate(),
      status: item?.status || "in-stock",
      notes: item?.notes || "",
    },
  });

  const onSubmit = async (data: InventoryItemFormValues) => {
    setIsSubmitting(true);
    try {
      if (item?.id) {
        // Update existing item
        const { error } = await supabase
          .from('inventory_items')
          .update({
            item_name: data.item_name,
            category: data.category,
            quantity: data.quantity,
            unit: data.unit,
            unit_cost: data.unit_cost,
            reorder_level: data.reorder_level,
            supplier: data.supplier,
            location: data.location,
            expiry_date: data.expiry_date ? data.expiry_date.toISOString() : null,
            status: data.status,
            notes: data.notes
          })
          .eq('id', item.id);

        if (error) throw error;
        toast({
          title: "Item Updated",
          description: `${data.item_name} has been updated in inventory.`
        });
      } else {
        // Add new item
        const { error } = await supabase
          .from('inventory_items')
          .insert([{
            item_name: data.item_name,
            category: data.category,
            quantity: data.quantity,
            unit: data.unit,
            unit_cost: data.unit_cost,
            reorder_level: data.reorder_level,
            supplier: data.supplier,
            location: data.location,
            expiry_date: data.expiry_date ? data.expiry_date.toISOString() : null,
            status: data.status,
            notes: data.notes
          }]);

        if (error) throw error;
        toast({
          title: "Item Added",
          description: `${data.item_name} has been added to inventory.`
        });
      }
      onSuccess();
    } catch (error) {
      console.error('Error submitting inventory item:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Could not save inventory item. Please try again later."
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>{item ? 'Edit Inventory Item' : 'Add New Inventory Item'}</CardTitle>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <Tabs defaultValue="basic" className="w-full">
              <TabsList className="mb-4">
                <TabsTrigger value="basic">Basic Information</TabsTrigger>
                <TabsTrigger value="details">Additional Details</TabsTrigger>
              </TabsList>
              
              <TabsContent value="basic" className="space-y-4">
                <FormField
                  control={form.control}
                  name="item_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Item Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Surgical Gloves" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="category"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Category</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select category" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {categories.map(category => (
                              <SelectItem key={category} value={category}>{category}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="status"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Status</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select status" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="in-stock">In Stock</SelectItem>
                            <SelectItem value="low-stock">Low Stock</SelectItem>
                            <SelectItem value="out-of-stock">Out of Stock</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="quantity"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Quantity</FormLabel>
                        <FormControl>
                          <Input type="number" min="0" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="unit"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Unit</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select unit" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {units.map(unit => (
                              <SelectItem key={unit} value={unit}>{unit}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </TabsContent>
              
              <TabsContent value="details" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="unit_cost"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Unit Cost ($)</FormLabel>
                        <FormControl>
                          <Input type="number" min="0" step="0.01" {...field} value={field.value || ""} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="reorder_level"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Reorder Level</FormLabel>
                        <FormControl>
                          <Input type="number" min="0" {...field} value={field.value || ""} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="supplier"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Supplier</FormLabel>
                        <FormControl>
                          <Input placeholder="Supplier name" {...field} value={field.value || ""} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="location"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Storage Location</FormLabel>
                        <FormControl>
                          <Input placeholder="Warehouse A, Shelf 3" {...field} value={field.value || ""} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <FormField
                  control={form.control}
                  name="expiry_date"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>Expiry Date</FormLabel>
                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant={"outline"}
                              className={cn(
                                "w-full pl-3 text-left font-normal",
                                !field.value && "text-muted-foreground"
                              )}
                            >
                              {field.value ? (
                                format(field.value, "PPP")
                              ) : (
                                <span>Pick a date</span>
                              )}
                              <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={field.value || undefined}
                            onSelect={field.onChange}
                            disabled={(date) =>
                              date < new Date()
                            }
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notes</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Additional information about this item..." 
                          className="min-h-[100px]" 
                          {...field} 
                          value={field.value || ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </TabsContent>

              <div className="flex justify-end space-x-4 mt-6">
                <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Saving..." : item ? "Update Item" : "Add Item"}
                </Button>
              </div>
            </Tabs>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
