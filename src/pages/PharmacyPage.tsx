
import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MedicationsList } from "@/components/pharmacy/MedicationsList";
import { PrescriptionsList } from "@/components/pharmacy/PrescriptionsList";
import { InventoryManagement } from "@/components/pharmacy/InventoryManagement";

export default function PharmacyPage() {
  const [activeTab, setActiveTab] = useState("prescriptions");

  return (
    <AppLayout>
      <PageHeader
        title="Pharmacy"
        subtitle="Manage prescriptions, medications, and inventory"
      />

      <Tabs defaultValue="prescriptions" className="w-full" value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid grid-cols-3 mb-4">
          <TabsTrigger value="prescriptions">Prescriptions</TabsTrigger>
          <TabsTrigger value="medications">Medications</TabsTrigger>
          <TabsTrigger value="inventory">Inventory</TabsTrigger>
        </TabsList>
        <TabsContent value="prescriptions">
          <PrescriptionsList />
        </TabsContent>
        <TabsContent value="medications">
          <MedicationsList />
        </TabsContent>
        <TabsContent value="inventory">
          <InventoryManagement />
        </TabsContent>
      </Tabs>
    </AppLayout>
  );
}
