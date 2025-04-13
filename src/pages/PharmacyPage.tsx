
import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PrescriptionsList } from "@/components/pharmacy/PrescriptionsList";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useForm } from "react-hook-form";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, PlusCircle, ShoppingCart } from "lucide-react";

type InventoryItem = {
  id: string;
  item_name: string;
  category: string;
  unit: string;
  quantity: number;
  unit_cost: number | null;
  status: string;
  reorder_level: number | null;
  notes: string | null;
  location: string | null;
  supplier: string | null;
};

type PharmacyInventoryRequest = {
  id: string;
  item_id: string;
  item_name: string;
  quantity_requested: number;
  status: string;
  notes: string | null;
  request_date: string;
  approved_date: string | null;
  fulfilled_date: string | null;
};

export default function PharmacyPage() {
  const [activeTab, setActiveTab] = useState("inventory");
  const [isRequestDialogOpen, setIsRequestDialogOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const queryClient = useQueryClient();

  const { data: inventory, isLoading: inventoryLoading } = useQuery({
    queryKey: ["pharmacy-inventory"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("inventory_items")
        .select("*")
        .eq("category", "Medication")
        .order("item_name");
      
      if (error) {
        toast.error("Failed to load pharmacy inventory");
        throw error;
      }
      
      return data as InventoryItem[];
    },
  });

  const { data: inventoryRequests, isLoading: requestsLoading } = useQuery({
    queryKey: ["pharmacy-inventory-requests"],
    queryFn: async () => {
      try {
        // Try to use RPC function first
        let result;
        
        try {
          const { data, error } = await supabase.rpc('get_pharmacy_inventory_requests');
          if (!error) {
            result = data;
          }
        } catch (rpcError) {
          console.log("RPC function not available, falling back to regular query");
        }
        
        // Fallback if RPC doesn't work
        if (!result) {
          const { data, error } = await supabase
            .from("inventory_items")
            .select("*")
            .eq("category", "Medication")
            .eq("status", "requested")
            .order("item_name");
          
          if (error) throw error;
          
          result = data.map(item => ({
            id: item.id,
            item_id: item.id,
            item_name: item.item_name,
            quantity_requested: item.notes ? parseInt(item.notes.match(/Requested: (\d+)/)?.[1] || "0") : 0,
            status: item.status,
            notes: item.notes,
            request_date: item.updated_at,
            approved_date: null,
            fulfilled_date: null,
          }));
        }
        
        return result as PharmacyInventoryRequest[];
      } catch (error) {
        console.error("Error with inventory requests:", error);
        toast.error("Failed to load inventory requests");
        return [] as PharmacyInventoryRequest[];
      }
    },
  });

  const { data: mainInventory, isLoading: mainInventoryLoading } = useQuery({
    queryKey: ["main-inventory-medications"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("inventory_items")
        .select("*")
        .eq("category", "Medication")
        .gt("quantity", 0)
        .order("item_name");
      
      if (error) {
        toast.error("Failed to load main inventory medications");
        throw error;
      }
      
      return data as InventoryItem[];
    },
  });

  const requestForm = useForm({
    defaultValues: {
      item_id: "",
      quantity_requested: 1,
      notes: "",
    },
  });

  const createInventoryRequest = useMutation({
    mutationFn: async (data: any) => {
      try {
        // Try to use the RPC function first
        try {
          const { error } = await supabase
            .rpc('create_inventory_request', {
              p_item_id: data.item_id,
              p_quantity: data.quantity_requested,
              p_notes: data.notes || null
            });
          
          if (!error) {
            return { success: true };
          }
        } catch (rpcError) {
          console.error("Error using RPC function:", rpcError);
        }
        
        // Fallback if the RPC function doesn't exist
        const { error } = await supabase
          .from("inventory_items")
          .update({
            notes: `Requested: ${data.quantity_requested} units. Notes: ${data.notes || 'None'}`,
            status: "requested"
          })
          .eq("id", data.item_id);
        
        if (error) {
          throw error;
        }
        
        return { success: true };
      } catch (error) {
        console.error("Error creating request:", error);
        throw error;
      }
    },
    onSuccess: () => {
      toast.success("Inventory request submitted successfully");
      setIsRequestDialogOpen(false);
      requestForm.reset();
      queryClient.invalidateQueries({ queryKey: ["pharmacy-inventory-requests"] });
      queryClient.invalidateQueries({ queryKey: ["main-inventory-medications"] });
      queryClient.invalidateQueries({ queryKey: ["pharmacy-inventory"] });
    },
    onError: (error) => {
      console.error("Error creating inventory request:", error);
      toast.error("Failed to create inventory request");
    },
  });

  const onSubmitRequest = (data: any) => {
    createInventoryRequest.mutate(data);
  };

  const filteredInventory = inventory?.filter(item => 
    item.item_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (item.supplier && item.supplier.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <AppLayout>
      <PageHeader
        title="Pharmacy"
        subtitle="Manage prescriptions and pharmacy inventory"
      />

      <Tabs defaultValue={activeTab} className="w-full" value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid grid-cols-3 mb-4">
          <TabsTrigger value="inventory">Inventory</TabsTrigger>
          <TabsTrigger value="requests">Inventory Requests</TabsTrigger>
          <TabsTrigger value="prescriptions">Prescriptions</TabsTrigger>
        </TabsList>

        <TabsContent value="inventory">
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <div className="relative w-full max-w-sm">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search medications..."
                  className="pl-8"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <Button onClick={() => setIsRequestDialogOpen(true)}>
                <ShoppingCart className="mr-2 h-4 w-4" />
                Request Medications
              </Button>
            </div>
            
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg">Pharmacy Inventory</CardTitle>
              </CardHeader>
              <CardContent>
                {inventoryLoading ? (
                  <div className="text-center py-8">Loading inventory...</div>
                ) : filteredInventory && filteredInventory.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Medication Name</TableHead>
                        <TableHead>Unit</TableHead>
                        <TableHead>Quantity</TableHead>
                        <TableHead>Unit Cost</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Location</TableHead>
                        <TableHead>Supplier</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredInventory.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell className="font-medium">{item.item_name}</TableCell>
                          <TableCell>{item.unit}</TableCell>
                          <TableCell className={item.quantity <= (item.reorder_level || 10) ? "text-red-500 font-medium" : ""}>
                            {item.quantity}
                          </TableCell>
                          <TableCell>₹{item.unit_cost || 0}</TableCell>
                          <TableCell>
                            <Badge
                              className={
                                item.status === "in-stock"
                                  ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300"
                                  : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300"
                              }
                            >
                              {item.status}
                            </Badge>
                          </TableCell>
                          <TableCell>{item.location || "—"}</TableCell>
                          <TableCell>{item.supplier || "—"}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    {searchTerm ? "No medications found matching your search" : "No medications found in pharmacy inventory"}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        
        <TabsContent value="requests">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Inventory Requests</CardTitle>
            </CardHeader>
            <CardContent>
              {requestsLoading ? (
                <div className="text-center py-8">Loading requests...</div>
              ) : inventoryRequests && inventoryRequests.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Item</TableHead>
                      <TableHead>Quantity</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Request Date</TableHead>
                      <TableHead>Approved Date</TableHead>
                      <TableHead>Fulfilled Date</TableHead>
                      <TableHead>Notes</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {inventoryRequests.map((request) => (
                      <TableRow key={request.id}>
                        <TableCell className="font-medium">{request.item_name}</TableCell>
                        <TableCell>{request.quantity_requested}</TableCell>
                        <TableCell>
                          <Badge
                            className={
                              request.status === "fulfilled"
                                ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300"
                                : request.status === "approved"
                                ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300"
                                : request.status === "rejected"
                                ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300"
                                : "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300"
                            }
                          >
                            {request.status}
                          </Badge>
                        </TableCell>
                        <TableCell>{new Date(request.request_date).toLocaleDateString()}</TableCell>
                        <TableCell>{request.approved_date ? new Date(request.approved_date).toLocaleDateString() : "—"}</TableCell>
                        <TableCell>{request.fulfilled_date ? new Date(request.fulfilled_date).toLocaleDateString() : "—"}</TableCell>
                        <TableCell>{request.notes ? request.notes.replace(/Requested: \d+ units\. Notes: /, '') : "—"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  No inventory requests found
                </div>
              )}
              <div className="flex justify-end mt-4">
                <Button onClick={() => setIsRequestDialogOpen(true)}>
                  <PlusCircle className="mr-2 h-4 w-4" />
                  New Request
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="prescriptions">
          <PrescriptionsList />
        </TabsContent>
      </Tabs>

      <Dialog open={isRequestDialogOpen} onOpenChange={setIsRequestDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Request Medication from Inventory</DialogTitle>
          </DialogHeader>
          <Form {...requestForm}>
            <form onSubmit={requestForm.handleSubmit(onSubmitRequest)} className="space-y-6">
              <FormField
                control={requestForm.control}
                name="item_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Medication</FormLabel>
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select medication" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {mainInventory?.map(item => (
                          <SelectItem 
                            key={item.id} 
                            value={item.id || "default-item-id"}
                          >
                            {item.item_name} ({item.quantity} available)
                          </SelectItem>
                        ))}
                        {(!mainInventory || mainInventory.length === 0) && (
                          <SelectItem value="no-items-available">No medications available</SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />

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
                        onChange={(e) => field.onChange(parseInt(e.target.value) || 1)} 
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
                      <Textarea {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsRequestDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createInventoryRequest.isPending}>
                  {createInventoryRequest.isPending ? "Submitting..." : "Submit Request"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
