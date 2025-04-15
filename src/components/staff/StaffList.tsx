import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { format } from "date-fns";
import { Search, Plus, Edit, Trash, Loader2, RefreshCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/AuthContext";

// Define doctor and staff types
interface StaffMember {
  id: string;
  name: string;
  email: string;
  department: string;
  designation: string;
  joining_date: string;
  phone: string | null;
  status: string;
  user_id: string | null;
  created_at: string;
  updated_at: string;
  is_doctor?: boolean;
}

interface Doctor {
  id: string;
  name: string;
  email: string | null;
  department: string;
  specialization: string;
  contact_number: string | null;
  created_at: string;
  is_doctor: true;
}

type StaffOrDoctor = StaffMember | Doctor;

export function StaffList() {
  const [searchTerm, setSearchTerm] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState<string | null>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<StaffOrDoctor | null>(null);
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Fetch staff including doctors
  const { data: staffData, isLoading, error, refetch } = useQuery({
    queryKey: ["staff"],
    queryFn: async () => {
      // Get regular staff
      const { data: staffMembers, error: staffError } = await supabase
        .from("staff")
        .select("*")
        .order("name");

      if (staffError) {
        throw staffError;
      }

      // Get doctors and transform them to match staff structure
      const { data: doctorData, error: doctorError } = await supabase
        .from("doctors")
        .select("*")
        .order("name");

      if (doctorError) {
        throw doctorError;
      }

      // Transform doctors to match staff structure
      const doctorsAsStaff = doctorData.map(doctor => ({
        id: doctor.id,
        name: doctor.name,
        email: doctor.email || "",
        phone: doctor.contact_number || "",
        department: doctor.department,
        designation: doctor.specialization, 
        joining_date: doctor.created_at,
        status: "active",
        is_doctor: true // Flag to identify doctor entries
      }));

      // Combine both datasets
      return [...staffMembers, ...doctorsAsStaff] as StaffOrDoctor[];
    },
  });

  // Fetch departments for filter
  const { data: departments } = useQuery({
    queryKey: ["departments"],
    queryFn: async () => {
      // Fetch departments from staff table
      const { data: staffDepts, error: staffDeptError } = await supabase
        .from("staff")
        .select("department")
        .order("department");

      if (staffDeptError) throw staffDeptError;

      // Fetch departments from doctors table
      const { data: doctorDepts, error: doctorDeptError } = await supabase
        .from("doctors")
        .select("department")
        .order("department");

      if (doctorDeptError) throw doctorDeptError;

      // Combine unique departments from both tables
      const allDepartments = [...staffDepts, ...doctorDepts];
      const uniqueDepartments = [...new Set(allDepartments.map(item => item.department))];
      return uniqueDepartments.filter(Boolean); // Filter out null/undefined
    },
  });

  // Create new staff member
  const createStaffMutation = useMutation({
    mutationFn: async (data: any) => {
      const { error } = await supabase
        .from("staff")
        .insert([{
          name: data.name,
          email: data.email,
          phone: data.phone,
          department: data.department,
          designation: data.designation,
          joining_date: data.joining_date,
          status: "active",
        }]);

      if (error) throw error;
      return true;
    },
    onSuccess: () => {
      toast.success("Staff member added successfully");
      setIsCreateDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ["staff"] });
    },
    onError: (error) => {
      toast.error("Failed to add staff member");
      console.error("Error adding staff:", error);
    }
  });

  // Update staff
  const updateStaffMutation = useMutation({
    mutationFn: async (data: any) => {
      // Check if this is a doctor (we shouldn't update doctor records from here)
      if (selectedStaff && 'is_doctor' in selectedStaff && selectedStaff.is_doctor) {
        toast.error("Doctor records should be updated from the Doctors page");
        return false;
      }

      const { error } = await supabase
        .from("staff")
        .update({
          name: data.name,
          email: data.email,
          phone: data.phone,
          department: data.department,
          designation: data.designation,
          status: data.status,
        })
        .eq("id", selectedStaff!.id);

      if (error) throw error;
      return true;
    },
    onSuccess: () => {
      toast.success("Staff member updated successfully");
      setIsEditDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ["staff"] });
    },
    onError: (error) => {
      toast.error("Failed to update staff member");
      console.error("Error updating staff:", error);
    }
  });

  // Delete staff
  const deleteStaffMutation = useMutation({
    mutationFn: async () => {
      // Check if this is a doctor (we shouldn't delete doctor records from here)
      if (selectedStaff && 'is_doctor' in selectedStaff && selectedStaff.is_doctor) {
        toast.error("Doctor records should be managed from the Doctors page");
        return false;
      }

      const { error } = await supabase
        .from("staff")
        .delete()
        .eq("id", selectedStaff!.id);

      if (error) throw error;
      return true;
    },
    onSuccess: () => {
      toast.success("Staff member deleted successfully");
      setIsDeleteDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ["staff"] });
    },
    onError: (error) => {
      toast.error("Failed to delete staff member");
      console.error("Error deleting staff:", error);
    }
  });

  // Create form
  const createForm = useForm({
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      department: "",
      designation: "",
      joining_date: new Date().toISOString().split('T')[0],
    },
  });

  // Edit form
  const editForm = useForm({
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      department: "",
      designation: "",
      status: "active",
    },
  });

  // Set edit form values when selectedStaff changes
  useEffect(() => {
    if (selectedStaff) {
      editForm.reset({
        name: selectedStaff.name || "",
        email: selectedStaff.email || "",
        phone: 'phone' in selectedStaff ? selectedStaff.phone || "" : 'contact_number' in selectedStaff ? selectedStaff.contact_number || "" : "",
        department: selectedStaff.department || "",
        designation: 'designation' in selectedStaff ? selectedStaff.designation || "" : 'specialization' in selectedStaff ? selectedStaff.specialization || "" : "",
        status: 'status' in selectedStaff ? selectedStaff.status || "active" : "active",
      });
    }
  }, [selectedStaff, editForm]);

  // Filter staff
  const filteredStaff = staffData?.filter((staff) => {
    const nameMatch = staff.name.toLowerCase().includes(searchTerm.toLowerCase());
    const departmentMatch = !departmentFilter || staff.department === departmentFilter;
    return nameMatch && departmentMatch;
  });

  // Handle create form submit
  const handleCreateSubmit = (data: any) => {
    createStaffMutation.mutate(data);
  };

  // Handle edit form submit
  const handleEditSubmit = (data: any) => {
    updateStaffMutation.mutate(data);
  };

  // Choose staff for edit
  const handleEditStaff = (staff: StaffOrDoctor) => {
    setSelectedStaff(staff);
    setIsEditDialogOpen(true);
  };

  // Choose staff for delete
  const handleDeleteStaff = (staff: StaffOrDoctor) => {
    setSelectedStaff(staff);
    setIsDeleteDialogOpen(true);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-64">
        <p className="text-red-500 mb-4">Error loading staff data</p>
        <Button onClick={() => refetch()}>
          <RefreshCcw className="mr-2 h-4 w-4" />
          Retry
        </Button>
      </div>
    );
  }

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Staff Directory</CardTitle>
            <CardDescription>Manage hospital staff and their departments</CardDescription>
          </div>
          <Button onClick={() => setIsCreateDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Staff
          </Button>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search staff by name..."
                className="pl-8"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <Select
              value={departmentFilter || ""}
              onValueChange={(value) => setDepartmentFilter(value || null)}
            >
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Filter by department" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Departments</SelectItem>
                {departments?.map((department) => (
                  <SelectItem key={department} value={department}>{department}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Designation</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[100px] text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredStaff?.length ? (
                  filteredStaff.map((staff) => (
                    <TableRow key={staff.id}>
                      <TableCell className="font-medium">{staff.name}</TableCell>
                      <TableCell>{staff.department}</TableCell>
                      <TableCell>
                        {'designation' in staff ? staff.designation : 'specialization' in staff ? staff.specialization : ''}
                      </TableCell>
                      <TableCell>
                        {staff.email && <div className="text-sm">{staff.email}</div>}
                        {'phone' in staff && staff.phone ? (
                          <div className="text-sm text-muted-foreground">{staff.phone}</div>
                        ) : 'contact_number' in staff && staff.contact_number ? (
                          <div className="text-sm text-muted-foreground">{staff.contact_number}</div>
                        ) : null}
                      </TableCell>
                      <TableCell>
                        {staff.joining_date ? format(new Date(staff.joining_date), 'MMM d, yyyy') : '-'}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            'is_doctor' in staff && staff.is_doctor 
                              ? "outline" 
                              : 'status' in staff && staff.status === "active" 
                                ? "outline" 
                                : "secondary"
                          }
                          className={
                            'is_doctor' in staff && staff.is_doctor
                              ? "bg-blue-500/10 text-blue-500"
                              : 'status' in staff && staff.status === "active"
                                ? "bg-green-500/10 text-green-500"
                                : "bg-amber-500/10 text-amber-500"
                          }
                        >
                          {'is_doctor' in staff && staff.is_doctor ? "Doctor" : 'status' in staff ? staff.status : "Active"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end space-x-1">
                          {!('is_doctor' in staff && staff.is_doctor) && (
                            <>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleEditStaff(staff)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleDeleteStaff(staff)}
                              >
                                <Trash className="h-4 w-4" />
                              </Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-6 text-muted-foreground">
                      No staff found matching your criteria
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Create Staff Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Add New Staff Member</DialogTitle>
            <DialogDescription>Fill out the form below to add a new staff member</DialogDescription>
          </DialogHeader>
          <Form {...createForm}>
            <form onSubmit={createForm.handleSubmit(handleCreateSubmit)} className="space-y-4">
              <FormField
                control={createForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Full name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={createForm.control}
                  name="department"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Department</FormLabel>
                      <FormControl>
                        <Input placeholder="Department" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={createForm.control}
                  name="designation"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Designation</FormLabel>
                      <FormControl>
                        <Input placeholder="Designation" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={createForm.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="Email address" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={createForm.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phone</FormLabel>
                      <FormControl>
                        <Input placeholder="Phone number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <FormField
                control={createForm.control}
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
              
              <DialogFooter>
                <Button
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsCreateDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit"
                  disabled={createStaffMutation.isPending}
                >
                  {createStaffMutation.isPending ? "Adding..." : "Add Staff"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
      
      {/* Edit Staff Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Edit Staff Member</DialogTitle>
            <DialogDescription>Update staff member information</DialogDescription>
          </DialogHeader>
          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit(handleEditSubmit)} className="space-y-4">
              <FormField
                control={editForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Full name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex flex-col sm:flex-row gap-4">
                <FormField
                  control={editForm.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem className="flex-1">
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="Email address" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={editForm.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem className="flex-1">
                      <FormLabel>Phone</FormLabel>
                      <FormControl>
                        <Input placeholder="Phone number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div className="flex flex-col sm:flex-row gap-4">
                <FormField
                  control={editForm.control}
                  name="department"
                  render={({ field }) => (
                    <FormItem className="flex-1">
                      <FormLabel>Department</FormLabel>
                      <FormControl>
                        <Input placeholder="Department" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={editForm.control}
                  name="designation"
                  render={({ field }) => (
                    <FormItem className="flex-1">
                      <FormLabel>Designation</FormLabel>
                      <FormControl>
                        <Input placeholder="Job title" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={editForm.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
                        <SelectItem value="on_leave">On Leave</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsEditDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit"
                  disabled={updateStaffMutation.isPending}
                >
                  {updateStaffMutation.isPending ? "Updating..." : "Update Staff"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
      
      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Delete Staff Member</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this staff member? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button" 
              variant="outline" 
              onClick={() => setIsDeleteDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button 
              variant="destructive"
              onClick={() => deleteStaffMutation.mutate()}
              disabled={deleteStaffMutation.isPending}
            >
              {deleteStaffMutation.isPending ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
