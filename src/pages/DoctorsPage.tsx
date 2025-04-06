
import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { DoctorsList } from "@/components/doctors/DoctorsList";
import { DoctorForm } from "@/components/doctors/DoctorForm";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function DoctorsPage() {
  const [isAddingDoctor, setIsAddingDoctor] = useState(false);
  const [activeTab, setActiveTab] = useState("all");

  return (
    <AppLayout>
      <PageHeader
        title="Doctors"
        subtitle="Manage hospital doctors and specialists"
        actions={
          <Button onClick={() => setIsAddingDoctor(true)} disabled={isAddingDoctor}>
            <Plus className="mr-2 h-4 w-4" /> Add Doctor
          </Button>
        }
      />

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Doctor Management</CardTitle>
          <CardDescription>
            View, add, edit, and manage doctors and their specialties
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="all" className="w-full" value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="mb-4">
              <TabsTrigger value="all">All Doctors</TabsTrigger>
              <TabsTrigger value="specialists">Specialists</TabsTrigger>
              <TabsTrigger value="departments">By Department</TabsTrigger>
            </TabsList>
            <TabsContent value="all">
              {isAddingDoctor ? (
                <DoctorForm onCancel={() => setIsAddingDoctor(false)} onSuccess={() => setIsAddingDoctor(false)} />
              ) : (
                <DoctorsList filter="all" />
              )}
            </TabsContent>
            <TabsContent value="specialists">
              {isAddingDoctor ? (
                <DoctorForm onCancel={() => setIsAddingDoctor(false)} onSuccess={() => setIsAddingDoctor(false)} />
              ) : (
                <DoctorsList filter="specialists" />
              )}
            </TabsContent>
            <TabsContent value="departments">
              {isAddingDoctor ? (
                <DoctorForm onCancel={() => setIsAddingDoctor(false)} onSuccess={() => setIsAddingDoctor(false)} />
              ) : (
                <DoctorsList filter="departments" />
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </AppLayout>
  );
}
