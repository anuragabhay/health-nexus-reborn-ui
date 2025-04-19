
import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { CalendarIcon, PlusCircle, Search, Filter } from "lucide-react";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle,
  DialogFooter
} from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

// Update the Staff interface to match the actual database structure
interface Staff {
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
}

// Add a Doctor interface
interface Doctor {
  id: string;
  name: string;
  email: string | null;
  department: string;
  specialization: string;
  contact_number: string | null;
  experience: number | null;
  is_doctor?: true;
}

// Combined type for display
type StaffMember = Staff | (Doctor & { is_doctor: true });

export default function StaffPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const queryClient = useQueryClient();

  const form = useForm({
    defaultValues: {
      name: "",
      email: "",
      department: "",
      designation: "",
      phone: "",
      joining_date: null as Date | null,
    },
  });

  const { data: staffMembers, isLoading: staffLoading, refetch } = useQuery({
    queryKey: ["staff-combined"],
    queryFn: async () => {
      // Fetch regular staff
      const { data: staff, error: staffError } = await supabase
        .from("staff")
        .select("*")
        .order("name");
      
      if (staffError) {
        toast.error("Failed to load staff");
        throw staffError;
      }
      
      // Fetch doctors
      const { data: doctors, error: doctorsError } = await supabase
        .from("doctors")
        .select("*")
        .order("name");
      
      if (doctorsError) {
        toast.error("Failed to load doctors");
        throw doctorsError;
      }
      
      // Mark doctors with a special flag
      const doctorsWithFlag = doctors.map(doctor => ({
        ...doctor,
        is_doctor: true as const,
        status: "active", // Set a default status for doctors
      }));
      
      // Combine both lists
      return [...staff, ...doctorsWithFlag] as StaffMember[];
    },
  });

  const { data: departments } = useQuery({
    queryKey: ["departments-combined"],
    queryFn: async () => {
      const { data: staffDepts, error: staffError } = await supabase
        .from("staff")
        .select("department")
        .order("department");
      
      if (staffError) {
        toast.error("Failed to load staff departments");
        throw staffError;
      }

      const { data: doctorDepts, error: doctorError } = await supabase
        .from("doctors")
        .select("department")
        .order("department");
      
      if (doctorError) {
        toast.error("Failed to load doctor departments");
        throw doctorError;
      }
      
      // Combine and get unique departments
      const allDepartments = [...staffDepts, ...doctorDepts];
      const uniqueDepartments = [...new Set(allDepartments.map(item => item.department))];
      return uniqueDepartments;
    },
  });

  const createStaff = useMutation({
    mutationFn: async (data: any) => {
      const { error } = await supabase
        .from("staff")
        .insert({
          name: data.name,
          email: data.email,
          department: data.department,
          designation: data.designation,
          phone: data.phone,
          joining_date: data.joining_date,
          status: 'active',
        });
      
      if (error) {
        toast.error("Failed to create staff");
        throw error;
      }
    },
    onSuccess: () => {
      toast.success("Staff created successfully");
      setIsDialogOpen(false);
      form.reset();
      queryClient.invalidateQueries({ queryKey: ["staff-combined"] });
    },
    onError: (error) => {
      console.error("Error creating staff:", error);
    },
  });

  const filteredStaff = staffMembers?.filter((person) => {
    const nameMatch = person.name.toLowerCase().includes(searchTerm.toLowerCase());
    const departmentMatch = !departmentFilter || person.department === departmentFilter;
    return nameMatch && departmentMatch;
  });

  const onSubmit = (data: any) => {
    createStaff.mutate(data);
  };

  // Helper function to get position title (designation or specialization)
  const getPosition = (person: StaffMember) => {
    if ('is_doctor' in person && person.is_doctor) {
      return person.specialization;
    }
    return person.designation;
  };
  
  // Helper function to get contact info
  const getContact = (person: StaffMember) => {
    if ('is_doctor' in person && person.is_doctor) {
      return person.contact_number || '—';
    }
    return person.phone || '—';
  };

  return (
    <AppLayout>
      <PageHeader
        title="Staff Management"
        subtitle="Manage hospital staff members and their details"
      >
        <Button onClick={() => setIsDialogOpen(true)}>
          <PlusCircle className="mr-2 h-4 w-4" /> Add Staff
        </Button>
      </PageHeader>

      <Card className="mb-6">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">Staff Members</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <div className="relative flex-1">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="Search staff..." 
                  className="pl-8" 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <Select
                value={departmentFilter || "all"}
                onValueChange={(value) => setDepartmentFilter(value === "all" ? "" : value)}
              >
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filter by department" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Departments</SelectItem>
                  {departments?.map((dept) => (
                    <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button variant="outline" size="icon" onClick={() => refetch()}>
                <Filter className="h-4 w-4" />
              </Button>
            </div>

            {staffLoading ? (
              <div className="text-center py-8">Loading staff...</div>
            ) : filteredStaff && filteredStaff.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Position</TableHead>
                    <TableHead>Phone Number</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredStaff.map((person) => (
                    <TableRow key={person.id}>
                      <TableCell className="font-medium">{person.name}</TableCell>
                      <TableCell>{person.email || '—'}</TableCell>
                      <TableCell>{person.department}</TableCell>
                      <TableCell>{getPosition(person)}</TableCell>
                      <TableCell>{getContact(person)}</TableCell>
                      <TableCell>
                        {'is_doctor' in person ? (
                          <Badge variant="secondary" className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300">
                            Doctor
                          </Badge>
                        ) : (
                          <Badge variant={person.status === 'active' ? 'default' : 'secondary'}>
                            {person.status}
                          </Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                {searchTerm || departmentFilter ? "No staff match your filters" : "No staff found"}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Add New Staff Member</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Staff name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input placeholder="Staff email" type="email" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="department"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Department</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select department" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {departments?.map((dept) => (
                            <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="designation"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Designation</FormLabel>
                      <FormControl>
                        <Input placeholder="Staff designation" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="joining_date"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>Joining Date</FormLabel>
                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant={"outline"}
                              className={cn(
                                "w-full pl-3 text-left font-normal",
                                !field.value && "text-muted-foreground"
                              )}
                            >
                              {field.value ? (
                                format(field.value, "PPP")
                              ) : (
                                <span>Pick a date</span>
                              )}
                              <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={field.value}
                            onSelect={field.onChange}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phone Number</FormLabel>
                      <FormControl>
                        <Input placeholder="Staff phone number" type="tel" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createStaff.isPending}>
                  {createStaff.isPending ? "Creating..." : "Create Staff"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
