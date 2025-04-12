
import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PrescriptionsList } from "@/components/pharmacy/PrescriptionsList";
import { InventoryManagement } from "@/components/pharmacy/InventoryManagement";

export default function PharmacyPage() {
  const [activeTab, setActiveTab] = useState("prescriptions");

  return (
    <AppLayout>
      <PageHeader
        title="Pharmacy"
        subtitle="Manage prescriptions and pharmacy inventory"
      />

      <Tabs defaultValue="prescriptions" className="w-full" value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid grid-cols-2 mb-4">
          <TabsTrigger value="prescriptions">Prescriptions</TabsTrigger>
          <TabsTrigger value="inventory">Inventory</TabsTrigger>
        </TabsList>
        <TabsContent value="prescriptions">
          <PrescriptionsList />
        </TabsContent>
        <TabsContent value="inventory">
          <InventoryManagement />
        </TabsContent>
      </Tabs>
    </AppLayout>
  );
}
