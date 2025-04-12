import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PlusCircle, Pencil, Trash2, Search, Filter } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useForm } from "react-hook-form";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuGroup, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

type Patient = {
  id: string;
  first_name: string;
  last_name: string;
  gender: string | null;
  date_of_birth: string | null;
  email: string | null;
  contact_number: string | null;
  address: string | null;
  created_at: string;
  patient_type: string | null;
};

function PatientsPage() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [currentPatient, setCurrentPatient] = useState<Patient | null>(null);
  const [selectedType, setSelectedType] = useState<string | null>(null);

  const { data: patients, isLoading, refetch } = useQuery({
    queryKey: ["patients"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("patients")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        toast.error("Failed to fetch patients");
        throw error;
      }

      return (data as any[]).map(p => ({
        ...p,
        patient_type: p.patient_type || 'OPD'
      })) as Patient[];
    },
  });

  const addPatient = useMutation({
    mutationFn: async (newPatient: Omit<Patient, 'id' | 'created_at'>) => {
      const { data, error } = await supabase
        .from("patients")
        .insert([newPatient])
        .select();
        
      if (error) {
        throw error;
      }
      
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["patients"] });
      toast.success("Patient added successfully");
      setIsAddDialogOpen(false);
    },
    onError: (error) => {
      toast.error(`Error adding patient: ${error.message}`);
    }
  });

  const updatePatient = useMutation({
    mutationFn: async (updatedPatient: Patient) => {
      const { id, ...patientData } = updatedPatient;
      const { error } = await supabase
        .from("patients")
        .update(patientData)
        .eq("id", id);
        
      if (error) {
        throw error;
      }
      
      return updatedPatient;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["patients"] });
      toast.success("Patient updated successfully");
      setIsEditDialogOpen(false);
    },
    onError: (error) => {
      toast.error(`Error updating patient: ${error.message}`);
    }
  });

  const deletePatient = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("patients")
        .delete()
        .eq("id", id);
        
      if (error) {
        throw error;
      }
      
      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["patients"] });
      toast.success("Patient deleted successfully");
      setIsDeleteDialogOpen(false);
    },
    onError: (error) => {
      toast.error(`Error deleting patient: ${error.message}`);
    }
  });

  const filteredPatients = patients?.filter((patient) => {
    const fullName = `${patient.first_name} ${patient.last_name}`.toLowerCase();
    const matchesSearch = fullName.includes(searchTerm.toLowerCase()) || 
                         (patient.email && patient.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
                         (patient.contact_number && patient.contact_number.includes(searchTerm));
    
    if (selectedType) {
      return matchesSearch && patient.patient_type === selectedType;
    }
    
    return matchesSearch;
  });

  const form = useForm({
    defaultValues: {
      first_name: "",
      last_name: "",
      gender: "",
      date_of_birth: "",
      email: "",
      contact_number: "",
      address: "",
      patient_type: "OPD",
    },
  });

  const editForm = useForm({
    defaultValues: {
      first_name: "",
      last_name: "",
      gender: "",
      date_of_birth: "",
      email: "",
      contact_number: "",
      address: "",
      patient_type: "",
    },
  });

  const onSubmit = (values: any) => {
    addPatient.mutate(values);
  };

  const onEditSubmit = (values: any) => {
    if (currentPatient) {
      updatePatient.mutate({
        ...currentPatient,
        ...values
      });
    }
  };

  const handleEdit = (patient: Patient) => {
    setCurrentPatient(patient);
    editForm.reset({
      first_name: patient.first_name,
      last_name: patient.last_name,
      gender: patient.gender || "",
      date_of_birth: patient.date_of_birth ? patient.date_of_birth.split('T')[0] : "",
      email: patient.email || "",
      contact_number: patient.contact_number || "",
      address: patient.address || "",
      patient_type: patient.patient_type || "OPD",
    });
    setIsEditDialogOpen(true);
  };

  const handleDelete = (patient: Patient) => {
    setCurrentPatient(patient);
    setIsDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (currentPatient) {
      deletePatient.mutate(currentPatient.id);
    }
  };

  return (
    <AppLayout>
      <PageHeader title="Patients" subtitle="View and manage patient records" />
      
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-6 gap-4">
        <div className="w-full md:w-auto flex flex-col md:flex-row gap-2">
          <div className="relative w-full md:w-80">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search patients..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8"
            />
          </div>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon">
                <Filter className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56">
              <DropdownMenuGroup>
                <DropdownMenuItem onClick={() => setSelectedType(null)}>
                  All Patients
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setSelectedType("OPD")}>
                  OPD Patients
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setSelectedType("IPD")}>
                  IPD Patients
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setSelectedType("Emergency")}>
                  Emergency Patients
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        
        <Button onClick={() => setIsAddDialogOpen(true)}>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add Patient
        </Button>
      </div>
      
      {selectedType && (
        <div className="mb-4">
          <Badge variant="outline" className="bg-slate-100 text-slate-800">
            Filtered by: {selectedType}
            <button 
              className="ml-1 hover:text-slate-500" 
              onClick={() => setSelectedType(null)}
            >
              ×
            </button>
          </Badge>
        </div>
      )}
      
      <Tabs defaultValue="all">
        <TabsList>
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="opd">OPD</TabsTrigger>
          <TabsTrigger value="ipd">IPD</TabsTrigger>
          <TabsTrigger value="emergency">Emergency</TabsTrigger>
        </TabsList>
        
        <TabsContent value="all" className="mt-4">
          <Card>
            {renderPatientsTable(filteredPatients, isLoading, searchTerm, handleEdit, handleDelete)}
          </Card>
        </TabsContent>
        
        <TabsContent value="opd" className="mt-4">
          <Card>
            {renderPatientsTable(
              patients?.filter(p => p.patient_type === 'OPD'), 
              isLoading, 
              searchTerm,
              handleEdit,
              handleDelete
            )}
          </Card>
        </TabsContent>
        
        <TabsContent value="ipd" className="mt-4">
          <Card>
            {renderPatientsTable(
              patients?.filter(p => p.patient_type === 'IPD'), 
              isLoading, 
              searchTerm,
              handleEdit,
              handleDelete
            )}
          </Card>
        </TabsContent>
        
        <TabsContent value="emergency" className="mt-4">
          <Card>
            {renderPatientsTable(
              patients?.filter(p => p.patient_type === 'Emergency'), 
              isLoading, 
              searchTerm,
              handleEdit,
              handleDelete
            )}
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Add New Patient</DialogTitle>
          </DialogHeader>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="first_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>First Name</FormLabel>
                      <FormControl>
                        <Input required {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="last_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Last Name</FormLabel>
                      <FormControl>
                        <Input required {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="gender"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Gender</FormLabel>
                      <Select 
                        onValueChange={field.onChange} 
                        defaultValue={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select gender" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="Male">Male</SelectItem>
                          <SelectItem value="Female">Female</SelectItem>
                          <SelectItem value="Other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="date_of_birth"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Date of Birth</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input type="email" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="contact_number"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Contact Number</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <FormField
                control={form.control}
                name="patient_type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Patient Type</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select patient type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="OPD">OPD</SelectItem>
                        <SelectItem value="IPD">IPD</SelectItem>
                        <SelectItem value="Emergency">Emergency</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Address</FormLabel>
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
                <Button type="submit" disabled={addPatient.isPending}>
                  {addPatient.isPending ? "Adding..." : "Add Patient"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Edit Patient</DialogTitle>
          </DialogHeader>
          
          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit(onEditSubmit)} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={editForm.control}
                  name="first_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>First Name</FormLabel>
                      <FormControl>
                        <Input required {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={editForm.control}
                  name="last_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Last Name</FormLabel>
                      <FormControl>
                        <Input required {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={editForm.control}
                  name="gender"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Gender</FormLabel>
                      <Select 
                        onValueChange={field.onChange} 
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select gender" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="Male">Male</SelectItem>
                          <SelectItem value="Female">Female</SelectItem>
                          <SelectItem value="Other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={editForm.control}
                  name="date_of_birth"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Date of Birth</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={editForm.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input type="email" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={editForm.control}
                  name="contact_number"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Contact Number</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <FormField
                control={editForm.control}
                name="patient_type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Patient Type</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select patient type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="OPD">OPD</SelectItem>
                        <SelectItem value="IPD">IPD</SelectItem>
                        <SelectItem value="Emergency">Emergency</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={editForm.control}
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Address</FormLabel>
                    <FormControl>
                      <Textarea {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="flex justify-end space-x-2">
                <Button variant="outline" type="button" onClick={() => setIsEditDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={updatePatient.isPending}>
                  {updatePatient.isPending ? "Updating..." : "Update Patient"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Confirm Delete</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            Are you sure you want to delete {currentPatient?.first_name} {currentPatient?.last_name}? This action cannot be undone.
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={deletePatient.isPending}>
              {deletePatient.isPending ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}

function renderPatientsTable(
  patients: Patient[] | undefined, 
  isLoading: boolean, 
  searchTerm: string,
  onEdit: (patient: Patient) => void,
  onDelete: (patient: Patient) => void
) {
  if (isLoading) {
    return <div className="p-8 flex justify-center">Loading patients...</div>;
  }
  
  if (!patients || patients.length === 0) {
    return (
      <div className="p-8 text-center text-muted-foreground">
        {searchTerm ? "No patients found matching your search" : "No patients found"}
      </div>
    );
  }
  
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Type</TableHead>
          <TableHead>Gender</TableHead>
          <TableHead>Date of Birth</TableHead>
          <TableHead>Contact</TableHead>
          <TableHead>Email</TableHead>
          <TableHead>Address</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {patients.map((patient) => (
          <TableRow key={patient.id}>
            <TableCell className="font-medium">
              {patient.first_name} {patient.last_name}
            </TableCell>
            <TableCell>
              <Badge variant="outline" className={
                patient.patient_type === 'IPD' 
                  ? 'bg-blue-100 text-blue-800 border-blue-300' 
                  : 'bg-green-100 text-green-800 border-green-300'
              }>
                {patient.patient_type || "OPD"}
              </Badge>
            </TableCell>
            <TableCell>
              {patient.gender ? (
                <Badge 
                  variant="outline" 
                  className={
                    patient.gender.toLowerCase() === 'female' 
                      ? 'bg-pink-500/10 text-pink-500'
                      : patient.gender.toLowerCase() === 'male'
                        ? 'bg-blue-500/10 text-blue-500' 
                        : 'bg-purple-500/10 text-purple-500'
                  }
                >
                  {patient.gender}
                </Badge>
              ) : (
                '—'
              )}
            </TableCell>
            <TableCell>
              {patient.date_of_birth 
                ? format(new Date(patient.date_of_birth), 'dd/MM/yyyy') 
                : '—'}
            </TableCell>
            <TableCell>
              {patient.contact_number || '—'}
            </TableCell>
            <TableCell>
              {patient.email || '—'}
            </TableCell>
            <TableCell className="max-w-[200px] truncate">
              {patient.address || '—'}
            </TableCell>
            <TableCell className="text-right">
              <div className="flex justify-end space-x-1">
                <Button variant="ghost" size="icon" onClick={() => onEdit(patient)}>
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => onDelete(patient)}>
                  <Trash2 className="h-4 w-4 text-red-500" />
                </Button>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export default PatientsPage;
