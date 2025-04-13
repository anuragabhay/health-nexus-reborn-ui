
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PlusCircle, Edit, Trash2, FileEdit, Users, UserPlus, Stethoscope } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

type Staff = {
  id: string;
  name: string;
  email: string;
  department: string;
  designation: string;
  phone: string | null;
  joining_date: string;
  status: string;
  created_at: string;
  updated_at: string;
};

type Doctor = {
  id: string;
  name: string;
  email: string | null;
  department: string;
  specialization: string;
  qualification: string | null;
  experience: number | null;
  contact_number: string | null;
};

function StaffPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isAddDoctorDialogOpen, setIsAddDoctorDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("staff");
  const queryClient = useQueryClient();

  // Fetch staff members
  const { data: staff, isLoading: staffLoading, refetch: refetchStaff } = useQuery({
    queryKey: ["staff"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("staff")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        toast.error("Failed to fetch staff");
        throw error;
      }

      return data as Staff[];
    },
  });

  // Fetch doctors
  const { data: doctors, isLoading: doctorsLoading, refetch: refetchDoctors } = useQuery({
    queryKey: ["doctors"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("doctors")
        .select("*")
        .order("name", { ascending: true });

      if (error) {
        toast.error("Failed to fetch doctors");
        throw error;
      }

      return data as Doctor[];
    },
  });

  // Filter staff based on search term
  const filteredStaff = staff?.filter((member) => {
    return member.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
           member.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
           member.department.toLowerCase().includes(searchTerm.toLowerCase()) ||
           member.designation.toLowerCase().includes(searchTerm.toLowerCase());
  });

  // Filter doctors based on search term
  const filteredDoctors = doctors?.filter((doctor) => {
    return doctor.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
           (doctor.email && doctor.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
           doctor.department.toLowerCase().includes(searchTerm.toLowerCase()) ||
           doctor.specialization.toLowerCase().includes(searchTerm.toLowerCase());
  });

  // Staff form
  const staffForm = useForm({
    defaultValues: {
      name: "",
      email: "",
      department: "",
      designation: "",
      phone: "",
      joining_date: format(new Date(), "yyyy-MM-dd"),
      status: "active",
    },
  });

  // Doctor form
  const doctorForm = useForm({
    defaultValues: {
      name: "",
      email: "",
      department: "",
      specialization: "",
      qualification: "",
      experience: "",
      contact_number: "",
    },
  });

  // Add staff mutation
  const addStaff = useMutation({
    mutationFn: async (values: any) => {
      const { error } = await supabase.from("staff").insert([values]);
      
      if (error) {
        toast.error("Failed to add staff member");
        throw error;
      }
    },
    onSuccess: () => {
      toast.success("Staff member added successfully");
      setIsAddDialogOpen(false);
      staffForm.reset();
      refetchStaff();
    },
    onError: (error) => {
      console.error("Error adding staff member:", error);
    },
  });

  // Add doctor mutation
  const addDoctor = useMutation({
    mutationFn: async (values: any) => {
      const { error } = await supabase.from("doctors").insert([{
        ...values,
        experience: values.experience ? parseInt(values.experience) : null,
      }]);
      
      if (error) {
        toast.error("Failed to add doctor");
        throw error;
      }
    },
    onSuccess: () => {
      toast.success("Doctor added successfully");
      setIsAddDoctorDialogOpen(false);
      doctorForm.reset();
      refetchDoctors();
    },
    onError: (error) => {
      console.error("Error adding doctor:", error);
    },
  });

  // Handle staff form submission
  const onStaffSubmit = async (values: any) => {
    await addStaff.mutateAsync(values);
  };

  // Handle doctor form submission
  const onDoctorSubmit = async (values: any) => {
    await addDoctor.mutateAsync(values);
  };

  // Add to staff from doctor
  const addToStaff = async (doctor: Doctor) => {
    try {
      // Check if this doctor already exists as staff
      const { data: existingStaff, error: checkError } = await supabase
        .from("staff")
        .select("*")
        .eq("email", doctor.email)
        .maybeSingle();
      
      if (checkError) {
        toast.error("Failed to check existing staff");
        return;
      }
      
      if (existingStaff) {
        toast.info("This doctor is already registered as staff");
        return;
      }

      // Add the doctor as a staff member
      const { error } = await supabase
        .from("staff")
        .insert([{
          name: doctor.name,
          email: doctor.email || "",
          department: doctor.department,
          designation: "Doctor",
          phone: doctor.contact_number,
          joining_date: format(new Date(), "yyyy-MM-dd"),
          status: "active",
        }]);
      
      if (error) {
        toast.error("Failed to add doctor to staff");
        throw error;
      }
      
      toast.success("Doctor added to staff successfully");
      refetchStaff();
    } catch (error) {
      console.error("Error adding doctor to staff:", error);
    }
  };

  const departments = [
    "Administration",
    "Cardiology",
    "Dermatology",
    "Emergency",
    "Gastroenterology",
    "Gynecology",
    "Neurology",
    "Oncology",
    "Ophthalmology",
    "Orthopedics",
    "Pediatrics",
    "Psychiatry",
    "Radiology",
    "Surgery",
  ];

  const designations = [
    "Doctor",
    "Nurse",
    "Receptionist",
    "Administrator",
    "Pharmacist",
    "Lab Technician",
    "Physical Therapist",
    "Nutritionist",
    "Psychologist",
    "Janitor",
    "Security",
    "IT Support",
  ];

  return (
    <AppLayout>
      <PageHeader title="Staff Management" subtitle="Manage hospital staff and doctors" />
      
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center w-full max-w-sm">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid grid-cols-2 mb-4">
              <TabsTrigger value="staff">
                <Users className="mr-2 h-4 w-4" />
                Staff
              </TabsTrigger>
              <TabsTrigger value="doctors">
                <Stethoscope className="mr-2 h-4 w-4" />
                Doctors
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
        <div className="flex space-x-2">
          <div className="w-full max-w-sm">
            <Input 
              placeholder="Search..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full"
            />
          </div>
          {activeTab === "staff" ? (
            <Button onClick={() => setIsAddDialogOpen(true)}>
              <PlusCircle className="mr-2 h-4 w-4" />
              Add Staff
            </Button>
          ) : (
            <Button onClick={() => setIsAddDoctorDialogOpen(true)}>
              <PlusCircle className="mr-2 h-4 w-4" />
              Add Doctor
            </Button>
          )}
        </div>
      </div>
      
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsContent value="staff">
          <Card>
            {staffLoading ? (
              <div className="p-8 flex justify-center">Loading staff...</div>
            ) : filteredStaff && filteredStaff.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Designation</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Joining Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredStaff.map((member) => (
                    <TableRow key={member.id}>
                      <TableCell className="font-medium">
                        {member.name}
                      </TableCell>
                      <TableCell>
                        {member.designation}
                      </TableCell>
                      <TableCell>
                        {member.department}
                      </TableCell>
                      <TableCell>
                        {member.email}
                      </TableCell>
                      <TableCell>
                        {member.phone || '—'}
                      </TableCell>
                      <TableCell>
                        {format(new Date(member.joining_date), 'dd/MM/yyyy')}
                      </TableCell>
                      <TableCell>
                        <Badge
                          className={
                            member.status === "active"
                              ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300"
                              : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300"
                          }
                        >
                          {member.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" size="icon">
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="p-8 text-center text-muted-foreground">
                {searchTerm ? "No staff found matching your search" : "No staff found"}
              </div>
            )}
          </Card>
        </TabsContent>
        
        <TabsContent value="doctors">
          <Card>
            {doctorsLoading ? (
              <div className="p-8 flex justify-center">Loading doctors...</div>
            ) : filteredDoctors && filteredDoctors.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Specialization</TableHead>
                    <TableHead>Qualification</TableHead>
                    <TableHead>Experience</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredDoctors.map((doctor) => (
                    <TableRow key={doctor.id}>
                      <TableCell className="font-medium">
                        {doctor.name}
                      </TableCell>
                      <TableCell>
                        {doctor.department}
                      </TableCell>
                      <TableCell>
                        {doctor.specialization}
                      </TableCell>
                      <TableCell>
                        {doctor.qualification || '—'}
                      </TableCell>
                      <TableCell>
                        {doctor.experience ? `${doctor.experience} years` : '—'}
                      </TableCell>
                      <TableCell>
                        {doctor.contact_number || '—'}
                      </TableCell>
                      <TableCell>
                        {doctor.email || '—'}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => addToStaff(doctor)}
                            title="Add to staff"
                          >
                            <UserPlus className="h-4 w-4 mr-1" />
                            Staff
                          </Button>
                          <Button variant="ghost" size="icon">
                            <FileEdit className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="p-8 text-center text-muted-foreground">
                {searchTerm ? "No doctors found matching your search" : "No doctors found"}
              </div>
            )}
          </Card>
        </TabsContent>
      </Tabs>

      {/* Add Staff Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Add New Staff Member</DialogTitle>
          </DialogHeader>
          
          <Form {...staffForm}>
            <form onSubmit={staffForm.handleSubmit(onStaffSubmit)} className="space-y-6">
              <FormField
                control={staffForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Full Name</FormLabel>
                    <FormControl>
                      <Input required {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={staffForm.control}
                  name="department"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Department</FormLabel>
                      <Select 
                        onValueChange={field.onChange} 
                        value={field.value || undefined}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select department" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {departments.map((dept) => (
                            <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={staffForm.control}
                  name="designation"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Designation</FormLabel>
                      <Select 
                        onValueChange={field.onChange} 
                        value={field.value || undefined}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select designation" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {designations.map((desig) => (
                            <SelectItem key={desig} value={desig}>{desig}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={staffForm.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input type="email" required {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={staffForm.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phone</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={staffForm.control}
                  name="joining_date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Joining Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={staffForm.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Status</FormLabel>
                      <Select 
                        onValueChange={field.onChange} 
                        value={field.value || undefined}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select status" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="active">Active</SelectItem>
                          <SelectItem value="inactive">Inactive</SelectItem>
                          <SelectItem value="on-leave">On Leave</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <DialogFooter>
                <Button variant="outline" type="button" onClick={() => setIsAddDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={addStaff.isPending}>
                  {addStaff.isPending ? "Adding..." : "Add Staff Member"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Add Doctor Dialog */}
      <Dialog open={isAddDoctorDialogOpen} onOpenChange={setIsAddDoctorDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Add New Doctor</DialogTitle>
          </DialogHeader>
          
          <Form {...doctorForm}>
            <form onSubmit={doctorForm.handleSubmit(onDoctorSubmit)} className="space-y-6">
              <FormField
                control={doctorForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Full Name</FormLabel>
                    <FormControl>
                      <Input required {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={doctorForm.control}
                  name="department"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Department</FormLabel>
                      <Select 
                        onValueChange={field.onChange} 
                        value={field.value || undefined}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select department" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {departments.map((dept) => (
                            <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={doctorForm.control}
                  name="specialization"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Specialization</FormLabel>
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
                  control={doctorForm.control}
                  name="qualification"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Qualification</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={doctorForm.control}
                  name="experience"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Experience (years)</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={doctorForm.control}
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
                  control={doctorForm.control}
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
              
              <DialogFooter>
                <Button variant="outline" type="button" onClick={() => setIsAddDoctorDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={addDoctor.isPending}>
                  {addDoctor.isPending ? "Adding..." : "Add Doctor"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}

export default StaffPage;
