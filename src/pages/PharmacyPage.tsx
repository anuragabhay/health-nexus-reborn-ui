
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PlusCircle, Search, FileText, AlertTriangle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useForm } from "react-hook-form";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";

type Medication = {
  id: string;
  name: string;
  description: string | null;
  dosage: string | null;
  price: number | null;
  created_at: string;
  updated_at: string;
};

function PharmacyPage() {
  const [activeTab, setActiveTab] = useState("medications");
  const [searchTerm, setSearchTerm] = useState("");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);

  const { data: medications, isLoading, refetch } = useQuery({
    queryKey: ["medications"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("medications")
        .select("*")
        .order("name");

      if (error) {
        toast.error("Failed to fetch medications");
        throw error;
      }

      return data as Medication[];
    },
  });

  // Filter medications based on search term
  const filteredMedications = medications?.filter((med) =>
    med.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (med.description && med.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (med.dosage && med.dosage.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const form = useForm({
    defaultValues: {
      name: "",
      description: "",
      dosage: "",
      price: "",
    },
  });

  const onSubmit = async (values: any) => {
    try {
      const numericPrice = values.price ? parseFloat(values.price) : null;
      
      const { error } = await supabase.from("medications").insert([{
        ...values,
        price: numericPrice,
      }]);
      
      if (error) {
        toast.error("Failed to add medication");
        throw error;
      }
      
      toast.success("Medication added successfully");
      setIsAddDialogOpen(false);
      form.reset();
      refetch();
    } catch (error) {
      console.error("Error adding medication:", error);
    }
  };

  return (
    <AppLayout>
      <PageHeader heading="Pharmacy" text="Manage medications and prescriptions" />
      
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <div className="flex items-center justify-between mb-6">
          <TabsList>
            <TabsTrigger value="medications">Medications</TabsTrigger>
            <TabsTrigger value="prescriptions">Prescriptions</TabsTrigger>
            <TabsTrigger value="inventory">Inventory</TabsTrigger>
          </TabsList>
          
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8 w-[200px] md:w-[300px]"
              />
            </div>
            <Button onClick={() => setIsAddDialogOpen(true)}>
              <PlusCircle className="mr-2 h-4 w-4" />
              Add {activeTab === "medications" ? "Medication" : activeTab === "prescriptions" ? "Prescription" : "Item"}
            </Button>
          </div>
        </div>
        
        <TabsContent value="medications" className="mt-0 pt-6">
          <Card>
            {isLoading ? (
              <div className="p-8 flex justify-center">Loading medications...</div>
            ) : filteredMedications && filteredMedications.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Dosage</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredMedications.map((medication) => (
                    <TableRow key={medication.id}>
                      <TableCell className="font-medium">{medication.name}</TableCell>
                      <TableCell>{medication.description || "—"}</TableCell>
                      <TableCell>{medication.dosage || "—"}</TableCell>
                      <TableCell>
                        {medication.price 
                          ? `₹${medication.price.toFixed(2)}` 
                          : "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" className="h-8">
                          <FileText className="h-4 w-4 mr-2" />
                          Details
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="p-8 text-center text-muted-foreground">
                {searchTerm ? "No medications found matching your search" : "No medications found"}
              </div>
            )}
          </Card>
        </TabsContent>
        
        <TabsContent value="prescriptions" className="mt-0 pt-6">
          <Card className="p-8">
            <div className="flex flex-col items-center justify-center text-center space-y-3">
              <div className="rounded-full bg-yellow-100 p-3 dark:bg-yellow-900">
                <AlertTriangle className="h-6 w-6 text-yellow-600 dark:text-yellow-300" />
              </div>
              <h3 className="text-lg font-medium">Prescriptions Coming Soon</h3>
              <p className="text-muted-foreground max-w-sm">
                This feature is currently under development. Check back later for updates.
              </p>
            </div>
          </Card>
        </TabsContent>
        
        <TabsContent value="inventory" className="mt-0 pt-6">
          <Card className="p-8">
            <div className="flex flex-col items-center justify-center text-center space-y-3">
              <div className="rounded-full bg-yellow-100 p-3 dark:bg-yellow-900">
                <AlertTriangle className="h-6 w-6 text-yellow-600 dark:text-yellow-300" />
              </div>
              <h3 className="text-lg font-medium">Inventory Management Coming Soon</h3>
              <p className="text-muted-foreground max-w-sm">
                This feature is currently under development. Check back later for updates.
              </p>
            </div>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Add New Medication</DialogTitle>
          </DialogHeader>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Medication Name</FormLabel>
                    <FormControl>
                      <Input required {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="dosage"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Dosage</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. 500mg, 10ml" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Price (₹)</FormLabel>
                    <FormControl>
                      <Input type="number" min="0" step="0.01" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="flex justify-end space-x-2">
                <Button variant="outline" type="button" onClick={() => setIsAddDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">
                  Add Medication
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}

export default PharmacyPage;
