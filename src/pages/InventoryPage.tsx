
import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { InventoryList } from "@/components/inventory/InventoryList";
import { InventoryForm } from "@/components/inventory/InventoryForm";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function InventoryPage() {
  const [isAddingItem, setIsAddingItem] = useState(false);
  const [activeTab, setActiveTab] = useState("all");

  return (
    <AppLayout>
      <PageHeader
        title="Inventory Management"
        subtitle="Track and manage hospital equipment and supplies"
        actions={
          <Button onClick={() => setIsAddingItem(true)} disabled={isAddingItem}>
            <Plus className="mr-2 h-4 w-4" /> Add Item
          </Button>
        }
      />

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
          </Tabs>
        </CardContent>
      </Card>
    </AppLayout>
  );
}
