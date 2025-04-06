
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PlusCircle, Building, Bed, Home } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useForm } from "react-hook-form";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";

// Define the proper types with all required properties
type Ward = {
  id: string;
  name: string;
  capacity: number;
  description: string | null;
  created_at: string;
  updated_at: string;
  bed_count?: number; // Add as optional since it's calculated
  occupied_beds?: number; // Add as optional since it's calculated
};

type Bed = {
  id: string;
  bed_number: string;
  ward_id: string | null;
  status: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
  ward_name?: string; // Add as optional since it's calculated
};

function FacilitiesPage() {
  const [activeTab, setActiveTab] = useState("wards");
  const [searchTerm, setSearchTerm] = useState("");
  const [isAddWardDialogOpen, setIsAddWardDialogOpen] = useState(false);
  const [isAddBedDialogOpen, setIsAddBedDialogOpen] = useState(false);

  const { data: wards, isLoading: wardsLoading, refetch: refetchWards } = useQuery({
    queryKey: ["wards"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("wards")
        .select("*")
        .order("name");

      if (error) {
        toast.error("Failed to fetch wards");
        throw error;
      }

      // Also fetch beds to count occupied/total beds per ward
      const { data: bedsData, error: bedsError } = await supabase
        .from("beds")
        .select("*");

      if (bedsError) {
        console.error("Error fetching beds:", bedsError);
        return data;
      }

      // Enhance ward data with bed counts
      return data.map((ward: Ward) => {
        const wardBeds = bedsData.filter((bed: Bed) => bed.ward_id === ward.id);
        const occupiedBeds = wardBeds.filter((bed: Bed) => bed.status === "occupied").length;
        
        return {
          ...ward,
          bed_count: wardBeds.length,
          occupied_beds: occupiedBeds,
        };
      }) as Ward[];
    },
  });

  const { data: beds, isLoading: bedsLoading, refetch: refetchBeds } = useQuery({
    queryKey: ["beds"],
    queryFn: async () => {
      const { data: bedsData, error: bedsError } = await supabase
        .from("beds")
        .select("*")
        .order("bed_number");

      if (bedsError) {
        toast.error("Failed to fetch beds");
        throw bedsError;
      }

      // Fetch wards to get ward names
      const { data: wardsData, error: wardsError } = await supabase
        .from("wards")
        .select("id, name");

      if (wardsError) {
        console.error("Error fetching wards:", wardsError);
        return bedsData;
      }

      // Enhance bed data with ward names
      return bedsData.map((bed: Bed) => {
        const ward = wardsData.find((w: Ward) => w.id === bed.ward_id);
        return {
          ...bed,
          ward_name: ward ? ward.name : "Unassigned",
        };
      }) as Bed[];
    },
  });

  const filteredWards = wards?.filter((ward) =>
    ward.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (ward.description && ward.description.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const filteredBeds = beds?.filter((bed) =>
    bed.bed_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (bed.ward_name && bed.ward_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (bed.notes && bed.notes.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const wardForm = useForm({
    defaultValues: {
      name: "",
      capacity: "",
      description: "",
    },
  });

  const bedForm = useForm({
    defaultValues: {
      bed_number: "",
      ward_id: "",
      status: "available",
      notes: "",
    },
  });

  const onSubmitWard = async (values: any) => {
    try {
      const { error } = await supabase.from("wards").insert([{
        name: values.name,
        capacity: parseInt(values.capacity),
        description: values.description,
      }]);
      
      if (error) {
        toast.error("Failed to add ward");
        throw error;
      }
      
      toast.success("Ward added successfully");
      setIsAddWardDialogOpen(false);
      wardForm.reset();
      refetchWards();
    } catch (error) {
      console.error("Error adding ward:", error);
    }
  };

  const onSubmitBed = async (values: any) => {
    try {
      const { error } = await supabase.from("beds").insert([{
        bed_number: values.bed_number,
        ward_id: values.ward_id || null,
        status: values.status,
        notes: values.notes,
      }]);
      
      if (error) {
        toast.error("Failed to add bed");
        throw error;
      }
      
      toast.success("Bed added successfully");
      setIsAddBedDialogOpen(false);
      bedForm.reset();
      refetchBeds();
      // Also refetch wards to update bed counts
      refetchWards();
    } catch (error) {
      console.error("Error adding bed:", error);
    }
  };

  return (
    <AppLayout>
      <PageHeader title="Facilities" subtitle="Manage hospital facilities, wards and beds" />
      
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <div className="flex items-center justify-between mb-6">
          <TabsList>
            <TabsTrigger value="wards">Wards</TabsTrigger>
            <TabsTrigger value="beds">Beds</TabsTrigger>
          </TabsList>
          
          <div className="flex items-center gap-2">
            <Input
              placeholder={`Search ${activeTab}...`}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-[200px] md:w-[300px]"
            />
            <Button 
              onClick={() => 
                activeTab === "wards" 
                  ? setIsAddWardDialogOpen(true) 
                  : setIsAddBedDialogOpen(true)
              }
            >
              <PlusCircle className="mr-2 h-4 w-4" />
              Add {activeTab === "wards" ? "Ward" : "Bed"}
            </Button>
          </div>
        </div>
        
        <TabsContent value="wards" className="mt-0 pt-6">
          <Card>
            {wardsLoading ? (
              <div className="p-8 flex justify-center">Loading wards...</div>
            ) : filteredWards && filteredWards.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Ward Name</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Capacity</TableHead>
                    <TableHead>Beds</TableHead>
                    <TableHead>Occupancy</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredWards.map((ward) => (
                    <TableRow key={ward.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center">
                          <Building className="h-4 w-4 mr-2 text-primary" />
                          {ward.name}
                        </div>
                      </TableCell>
                      <TableCell>{ward.description || "—"}</TableCell>
                      <TableCell>{ward.capacity}</TableCell>
                      <TableCell>
                        {typeof ward.bed_count === 'number' 
                          ? `${ward.bed_count} beds` 
                          : "Unknown"}
                      </TableCell>
                      <TableCell>
                        {typeof ward.bed_count === 'number' && typeof ward.occupied_beds === 'number' ? (
                          <div className="flex items-center">
                            <div className="w-32 h-2 bg-gray-200 rounded-full mr-2">
                              <div 
                                className="h-full bg-primary rounded-full" 
                                style={{ 
                                  width: `${(ward.occupied_beds / (ward.bed_count || 1)) * 100}%`
                                }}
                              />
                            </div>
                            <span className="text-xs">
                              {ward.occupied_beds}/{ward.bed_count || 0} beds
                            </span>
                          </div>
                        ) : "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="p-8 text-center text-muted-foreground">
                {searchTerm ? "No wards found matching your search" : "No wards found"}
              </div>
            )}
          </Card>
        </TabsContent>
        
        <TabsContent value="beds" className="mt-0 pt-6">
          <Card>
            {bedsLoading ? (
              <div className="p-8 flex justify-center">Loading beds...</div>
            ) : filteredBeds && filteredBeds.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Bed Number</TableHead>
                    <TableHead>Ward</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Notes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredBeds.map((bed) => (
                    <TableRow key={bed.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center">
                          <Bed className="h-4 w-4 mr-2 text-primary" />
                          {bed.bed_number}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center">
                          <Home className="h-4 w-4 mr-2 text-muted-foreground" />
                          {bed.ward_name || "Unassigned"}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          className={
                            bed.status === "available"
                              ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300"
                              : bed.status === "occupied"
                              ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300"
                              : "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300"
                          }
                        >
                          {bed.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{bed.notes || "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="p-8 text-center text-muted-foreground">
                {searchTerm ? "No beds found matching your search" : "No beds found"}
              </div>
            )}
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={isAddWardDialogOpen} onOpenChange={setIsAddWardDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Add New Ward</DialogTitle>
          </DialogHeader>
          
          <Form {...wardForm}>
            <form onSubmit={wardForm.handleSubmit(onSubmitWard)} className="space-y-6">
              <FormField
                control={wardForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Ward Name</FormLabel>
                    <FormControl>
                      <Input required {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={wardForm.control}
                name="capacity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Capacity</FormLabel>
                    <FormControl>
                      <Input type="number" min="1" required {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={wardForm.control}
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
                <Button variant="outline" type="button" onClick={() => setIsAddWardDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">
                  Add Ward
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={isAddBedDialogOpen} onOpenChange={setIsAddBedDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Add New Bed</DialogTitle>
          </DialogHeader>
          
          <Form {...bedForm}>
            <form onSubmit={bedForm.handleSubmit(onSubmitBed)} className="space-y-6">
              <FormField
                control={bedForm.control}
                name="bed_number"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Bed Number</FormLabel>
                    <FormControl>
                      <Input required {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={bedForm.control}
                name="ward_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Ward</FormLabel>
                    <select
                      className="w-full flex h-10 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                      {...field}
                    >
                      <option value="">Select Ward (Optional)</option>
                      {wards?.map((ward) => (
                        <option key={ward.id} value={ward.id}>
                          {ward.name}
                        </option>
                      ))}
                    </select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={bedForm.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <select
                      className="w-full flex h-10 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                      {...field}
                    >
                      <option value="available">Available</option>
                      <option value="occupied">Occupied</option>
                      <option value="maintenance">Maintenance</option>
                    </select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={bedForm.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes</FormLabel>
                    <FormControl>
                      <Textarea {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="flex justify-end space-x-2">
                <Button variant="outline" type="button" onClick={() => setIsAddBedDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">
                  Add Bed
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}

export default FacilitiesPage;
