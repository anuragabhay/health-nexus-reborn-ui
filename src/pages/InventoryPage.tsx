
import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { InventoryList } from "@/components/inventory/InventoryList";
import { InventoryForm } from "@/components/inventory/InventoryForm";
import { PharmacyRequestsList } from "@/components/pharmacy/PharmacyRequestsList";
import { Button } from "@/components/ui/button";
import { Plus, Pill, Package } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";

export default function InventoryPage() {
  const [isAddingItem, setIsAddingItem] = useState(false);
  const [activeTab, setActiveTab] = useState("all");
  const [activeSection, setActiveSection] = useState<"inventory" | "requests">("inventory");
  const queryClient = useQueryClient();

  // Get the count of pending pharmacy requests
  const { data: requestsCount, isLoading: countLoading, error: countError, refetch: refetchCount } = useQuery({
    queryKey: ["pharmacy-requests-count"],
    queryFn: async () => {
      try {
        const { data, error } = await supabase.rpc('get_pharmacy_inventory_requests');
        
        if (error) {
          console.error("Error fetching pharmacy requests count:", error);
          return 0;
        }
        
        // Count only the requested items
        return data ? data.filter((req: any) => req.status === "requested").length : 0;
      } catch (err) {
        console.error("Failed to fetch pharmacy requests count:", err);
        return 0;
      }
    }
  });

  // Force refetch count every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      refetchCount();
    }, 30000);
    
    return () => clearInterval(interval);
  }, [refetchCount]);

  // Handle error loading requests count
  useEffect(() => {
    if (countError) {
      toast.error("Failed to load medication requests. Please refresh the page.");
    }
  }, [countError]);

  return (
    <AppLayout>
      <PageHeader
        title="Inventory Management"
        subtitle="Track and manage hospital equipment, supplies, and medications"
      >
        <div className="flex space-x-2">
          <Button 
            variant={activeSection === "inventory" ? "default" : "outline"} 
            onClick={() => setActiveSection("inventory")}
          >
            <Package className="mr-2 h-4 w-4" />
            Inventory
          </Button>
          <Button 
            variant={activeSection === "requests" ? "default" : "outline"} 
            onClick={() => setActiveSection("requests")}
            className="relative"
          >
            <Pill className="mr-2 h-4 w-4" />
            Medication Requests
            {requestsCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs text-white">
                {requestsCount}
              </span>
            )}
          </Button>
          {activeSection === "inventory" && (
            <Button onClick={() => setIsAddingItem(true)} disabled={isAddingItem}>
              <Plus className="mr-2 h-4 w-4" /> Add Item
            </Button>
          )}
        </div>
      </PageHeader>

      {activeSection === "inventory" ? (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Inventory Items</CardTitle>
            <CardDescription>
              View, add, and manage inventory items in the hospital
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="all" className="w-full" value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="mb-4">
                <TabsTrigger value="all">All Items</TabsTrigger>
                <TabsTrigger value="critical">Low Stock</TabsTrigger>
                <TabsTrigger value="categories">By Category</TabsTrigger>
                <TabsTrigger value="medication">Medications</TabsTrigger>
              </TabsList>
              <TabsContent value="all">
                {isAddingItem ? (
                  <InventoryForm onCancel={() => setIsAddingItem(false)} onSuccess={() => setIsAddingItem(false)} />
                ) : (
                  <InventoryList filter="all" />
                )}
              </TabsContent>
              <TabsContent value="critical">
                {isAddingItem ? (
                  <InventoryForm onCancel={() => setIsAddingItem(false)} onSuccess={() => setIsAddingItem(false)} />
                ) : (
                  <InventoryList filter="critical" />
                )}
              </TabsContent>
              <TabsContent value="categories">
                {isAddingItem ? (
                  <InventoryForm onCancel={() => setIsAddingItem(false)} onSuccess={() => setIsAddingItem(false)} />
                ) : (
                  <InventoryList filter="categories" />
                )}
              </TabsContent>
              <TabsContent value="medication">
                {isAddingItem ? (
                  <InventoryForm 
                    onCancel={() => setIsAddingItem(false)} 
                    onSuccess={() => setIsAddingItem(false)}
                    initialCategory="Medication"
                  />
                ) : (
                  <InventoryList filter="medication" />
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Medication Requests</CardTitle>
            <CardDescription>
              Review and manage medication inventory requests
            </CardDescription>
          </CardHeader>
          <CardContent>
            <PharmacyRequestsList />
          </CardContent>
        </Card>
      )}
    </AppLayout>
  );
}
