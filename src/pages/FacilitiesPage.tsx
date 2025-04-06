
import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { WardsManagement } from "@/components/facilities/WardsManagement";
import { BedsManagement } from "@/components/facilities/BedsManagement";
import { OtherFacilities } from "@/components/facilities/OtherFacilities";

export default function FacilitiesPage() {
  const [activeTab, setActiveTab] = useState("wards");

  return (
    <AppLayout>
      <PageHeader
        title="Facilities Management"
        subtitle="Manage hospital wards, beds, and other facilities"
      />

      <Tabs defaultValue="wards" className="w-full" value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="wards">Wards</TabsTrigger>
          <TabsTrigger value="beds">Beds</TabsTrigger>
          <TabsTrigger value="other">Other Facilities</TabsTrigger>
        </TabsList>
        <TabsContent value="wards">
          <WardsManagement />
        </TabsContent>
        <TabsContent value="beds">
          <BedsManagement />
        </TabsContent>
        <TabsContent value="other">
          <OtherFacilities />
        </TabsContent>
      </Tabs>
    </AppLayout>
  );
}
