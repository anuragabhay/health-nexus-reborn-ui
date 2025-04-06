
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { PlusCircle, FileText, ArrowDownUp, Filter, Trash2, Edit, Download, Eye, Search, Receipt, MoreVertical, Printer } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format, addDays } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel
} from "@/components/ui/dropdown-menu";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

type Billing = {
  id: string;
  patient_id: string;
  patient_type?: string;
  invoice_number: string;
  issue_date: string;
  due_date: string | null;
  total_amount: number;
  paid_amount: number | null;
  payment_date: string | null;
  payment_method: string | null;
  payment_status: string;
  notes: string | null;
  patient_name?: string;
  created_at: string;
  updated_at: string;
};

type Patient = {
  id: string;
  first_name: string;
  last_name: string;
  patient_type?: string;
};

type BillingItem = {
  id: string;
  billing_id: string;
  item_description: string;
  item_type: string;
  quantity: number;
  unit_price: number;
  discount: number;
  total_price: number;
};

function BillingPage() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [patientTypeFilter, setPatientTypeFilter] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>("all");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedBilling, setSelectedBilling] = useState<Billing | null>(null);
  const [billingItems, setBillingItems] = useState<BillingItem[]>([]);
  const [sortConfig, setSortConfig] = useState({
    key: "issue_date",
    direction: "desc",
  });

  const { data: patients, isLoading: patientsLoading } = useQuery({
    queryKey: ["patients"],
    queryFn: async () => {
      // We need to handle the fact that 'patient_type' might not exist in the patients table
      const { data, error } = await supabase
        .from("patients")
        .select("id, first_name, last_name");
      
      if (error) {
        toast.error("Failed to fetch patients");
        throw error;
      }
      
      // Since patient_type doesn't exist, we'll assume a default value of "OPD"
      return data.map(patient => ({
        ...patient,
        patient_type: "OPD" // Set default patient type
      })) as Patient[];
    },
  });

  const { data: billings, isLoading: billingsLoading, refetch: refetchBillings } = useQuery({
    queryKey: ["billings"],
    queryFn: async () => {
      // First fetch all billings
      const { data: billingsData, error: billingsError } = await supabase
        .from("billings")
        .select("*")
        .order("created_at", { ascending: false });

      if (billingsError) {
        toast.error("Failed to fetch billing data");
        throw billingsError;
      }

      // Then fetch all patients to get their names
      const { data: patientsData, error: patientsError } = await supabase
        .from("patients")
        .select("id, first_name, last_name");

      if (patientsError) {
        console.error("Error fetching patients:", patientsError);
        // Return billings without patient names
        return billingsData as Billing[];
      }

      // Map patient names to billings
      const billingsWithPatientNames = billingsData.map((billing: any) => {
        const patient = patientsData.find((p) => p.id === billing.patient_id);
        return {
          ...billing,
          patient_name: patient 
            ? `${patient.first_name} ${patient.last_name}`
            : "Unknown Patient",
          patient_type: billing.patient_type || "OPD" // Use existing patient_type or default to "OPD"
        };
      });

      return billingsWithPatientNames as Billing[];
    },
  });

  const createBillingMutation = useMutation({
    mutationFn: async (formData: any) => {
      // Extract billing items and prepare them for insertion
      const { items, ...billingData } = formData;

      // Create the billing record
      const { data: newBilling, error: billingError } = await supabase
        .from("billings")
        .insert([billingData])
        .select()
        .single();

      if (billingError) {
        throw billingError;
      }

      // Create billing items
      if (items && items.length > 0) {
        const billingItems = items.map((item: any) => ({
          billing_id: newBilling.id,
          ...item
        }));

        const { error: itemsError } = await supabase
          .from("billing_items")
          .insert(billingItems);

        if (itemsError) {
          throw itemsError;
        }
      }

      return newBilling;
    },
    onSuccess: () => {
      toast.success("Invoice created successfully");
      queryClient.invalidateQueries({ queryKey: ["billings"] });
      setIsAddDialogOpen(false);
    },
    onError: (error) => {
      toast.error(`Failed to create invoice: ${error.message}`);
    }
  });

  const updateBillingMutation = useMutation({
    mutationFn: async (formData: any) => {
      const { id, ...updateData } = formData;
      
      const { error } = await supabase
        .from("billings")
        .update(updateData)
        .eq("id", id);
      
      if (error) throw error;
      
      return formData;
    },
    onSuccess: () => {
      toast.success("Billing updated successfully");
      queryClient.invalidateQueries({ queryKey: ["billings"] });
      setIsEditDialogOpen(false);
    },
    onError: (error) => {
      toast.error(`Failed to update billing: ${error.message}`);
    }
  });

  const deleteBillingMutation = useMutation({
    mutationFn: async (id: string) => {
      // First delete associated billing items
      const { error: itemsError } = await supabase
        .from("billing_items")
        .delete()
        .eq("billing_id", id);
        
      if (itemsError) throw itemsError;
      
      // Then delete the billing record
      const { error } = await supabase
        .from("billings")
        .delete()
        .eq("id", id);
        
      if (error) throw error;
      
      return id;
    },
    onSuccess: () => {
      toast.success("Invoice deleted successfully");
      queryClient.invalidateQueries({ queryKey: ["billings"] });
      setIsDeleteDialogOpen(false);
      setSelectedBilling(null);
    },
    onError: (error) => {
      toast.error(`Failed to delete invoice: ${error.message}`);
    }
  });

  const handleSort = (key: string) => {
    const direction = 
      sortConfig.key === key && sortConfig.direction === "asc" ? "desc" : "asc";
    setSortConfig({ key, direction });
  };

  const fetchBillingItems = async (billingId: string) => {
    const { data, error } = await supabase
      .from("billing_items")
      .select("*")
      .eq("billing_id", billingId);
      
    if (error) {
      console.error("Error fetching billing items:", error);
      toast.error("Failed to load invoice details");
      return;
    }
    
    setBillingItems(data);
  };

  const handleViewInvoice = async (billing: Billing) => {
    setSelectedBilling(billing);
    setIsViewDialogOpen(true);
    await fetchBillingItems(billing.id);
  };

  const handleEditInvoice = async (billing: Billing) => {
    setSelectedBilling(billing);
    setIsEditDialogOpen(true);
    await fetchBillingItems(billing.id);
  };

  const handleDeleteInvoice = (billing: Billing) => {
    setSelectedBilling(billing);
    setIsDeleteDialogOpen(true);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2
    }).format(amount);
  };

  // Filter billings by tab
  const getFilteredBillingsByTab = () => {
    if (!billings) return [];
    
    switch (activeTab) {
      case "pending":
        return billings.filter(b => b.payment_status === "pending");
      case "paid":
        return billings.filter(b => b.payment_status === "paid");
      case "overdue":
        return billings.filter(b => b.payment_status === "overdue");
      case "ipd":
        return billings.filter(b => b.patient_type === "IPD");
      case "opd":
        return billings.filter(b => b.patient_type === "OPD");
      default:
        return billings;
    }
  };

  // Filter and sort billings
  const sortedAndFilteredBillings = getFilteredBillingsByTab()
    ?.filter((billing) => {
      // Apply search term filter
      const matchesSearch = 
        (billing.invoice_number?.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (billing.patient_name?.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (billing.payment_method?.toLowerCase().includes(searchTerm.toLowerCase()));

      // Apply status filter if set
      const matchesStatus = 
        !statusFilter || 
        billing.payment_status === statusFilter;
      
      // Apply patient type filter if set
      const matchesPatientType =
        !patientTypeFilter ||
        billing.patient_type === patientTypeFilter;

      return matchesSearch && matchesStatus && matchesPatientType;
    })
    ?.sort((a, b) => {
      if (sortConfig.key === "total_amount" || sortConfig.key === "paid_amount") {
        // Handle numeric sorting
        const valueA = a[sortConfig.key as keyof Billing] as number || 0;
        const valueB = b[sortConfig.key as keyof Billing] as number || 0;
        return sortConfig.direction === "asc" ? valueA - valueB : valueB - valueA;
      } else {
        // Handle string sorting
        const valueA = String(a[sortConfig.key as keyof Billing] || "");
        const valueB = String(b[sortConfig.key as keyof Billing] || "");
        return sortConfig.direction === "asc" 
          ? valueA.localeCompare(valueB) 
          : valueB.localeCompare(valueA);
      }
    });

  const addForm = useForm({
    defaultValues: {
      patient_id: "",
      invoice_number: `INV-${Date.now().toString().slice(-6)}`,
      issue_date: new Date().toISOString().slice(0, 10),
      due_date: addDays(new Date(), 30).toISOString().slice(0, 10),
      total_amount: 0,
      paid_amount: 0,
      payment_status: "pending",
      notes: "",
      items: [] as any[]
    }
  });

  const editForm = useForm();

  useEffect(() => {
    if (selectedBilling && isEditDialogOpen) {
      editForm.reset({
        id: selectedBilling.id,
        patient_id: selectedBilling.patient_id,
        invoice_number: selectedBilling.invoice_number,
        issue_date: selectedBilling.issue_date.slice(0, 10),
        due_date: selectedBilling.due_date ? selectedBilling.due_date.slice(0, 10) : "",
        total_amount: selectedBilling.total_amount,
        paid_amount: selectedBilling.paid_amount || 0,
        payment_status: selectedBilling.payment_status,
        payment_method: selectedBilling.payment_method || "",
        payment_date: selectedBilling.payment_date ? selectedBilling.payment_date.slice(0, 10) : "",
        notes: selectedBilling.notes || ""
      });
    }
  }, [selectedBilling, isEditDialogOpen, editForm]);

  const onAddSubmit = (data: any) => {
    // Sample implementation - in a real app, items would be dynamically added by user
    const sampleItems = [
      {
        item_description: "Consultation Fee",
        item_type: "service",
        quantity: 1,
        unit_price: 500,
        discount: 0,
        total_price: 500
      },
      {
        item_description: "Medication",
        item_type: "product",
        quantity: 2,
        unit_price: 250,
        discount: 50,
        total_price: 450
      }
    ];
    
    const totalAmount = sampleItems.reduce((sum, item) => sum + item.total_price, 0);
    
    const finalData = {
      ...data,
      total_amount: totalAmount,
      items: sampleItems
    };
    
    createBillingMutation.mutate(finalData);
  };

  const onEditSubmit = (data: any) => {
    updateBillingMutation.mutate(data);
  };

  const confirmDelete = () => {
    if (selectedBilling) {
      deleteBillingMutation.mutate(selectedBilling.id);
    }
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case "paid":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
      case "overdue":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      default:
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
    }
  };

  return (
    <AppLayout>
      <PageHeader title="Billing" subtitle="Manage patient bills and payments" />
      
      <div className="mb-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-4">
            <TabsTrigger value="all">All Invoices</TabsTrigger>
            <TabsTrigger value="pending">Pending</TabsTrigger>
            <TabsTrigger value="paid">Paid</TabsTrigger>
            <TabsTrigger value="overdue">Overdue</TabsTrigger>
            <TabsTrigger value="ipd">IPD</TabsTrigger>
            <TabsTrigger value="opd">OPD</TabsTrigger>
          </TabsList>
        </Tabs>
      
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-4 gap-4">
          <div className="flex flex-col md:flex-row items-center gap-2 w-full md:w-auto">
            <div className="relative w-full md:w-[300px]">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Search invoices..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8 w-full"
              />
            </div>
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon">
                  <Filter className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-[200px]">
                <DropdownMenuLabel>Filter by Status</DropdownMenuLabel>
                <DropdownMenuItem onClick={() => setStatusFilter(null)}>
                  All Status
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setStatusFilter("paid")}>
                  Paid
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setStatusFilter("pending")}>
                  Pending
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setStatusFilter("overdue")}>
                  Overdue
                </DropdownMenuItem>
                
                <DropdownMenuSeparator />
                
                <DropdownMenuLabel>Filter by Patient Type</DropdownMenuLabel>
                <DropdownMenuItem onClick={() => setPatientTypeFilter(null)}>
                  All Types
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setPatientTypeFilter("IPD")}>
                  IPD
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setPatientTypeFilter("OPD")}>
                  OPD
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          
          <Button onClick={() => setIsAddDialogOpen(true)}>
            <PlusCircle className="mr-2 h-4 w-4" />
            Create Invoice
          </Button>
        </div>
      </div>
      
      <Card>
        {billingsLoading ? (
          <div className="p-4">
            <div className="space-y-3">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          </div>
        ) : sortedAndFilteredBillings && sortedAndFilteredBillings.length > 0 ? (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead 
                    className="cursor-pointer"
                    onClick={() => handleSort("invoice_number")}
                  >
                    <div className="flex items-center">
                      Invoice #
                      {sortConfig.key === "invoice_number" && (
                        <ArrowDownUp className={`ml-1 h-4 w-4 ${
                          sortConfig.direction === "asc" ? "rotate-180" : ""
                        }`} />
                      )}
                    </div>
                  </TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead 
                    className="cursor-pointer"
                    onClick={() => handleSort("issue_date")}
                  >
                    <div className="flex items-center">
                      Issue Date
                      {sortConfig.key === "issue_date" && (
                        <ArrowDownUp className={`ml-1 h-4 w-4 ${
                          sortConfig.direction === "asc" ? "rotate-180" : ""
                        }`} />
                      )}
                    </div>
                  </TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead 
                    className="cursor-pointer"
                    onClick={() => handleSort("total_amount")}
                  >
                    <div className="flex items-center">
                      Total Amount
                      {sortConfig.key === "total_amount" && (
                        <ArrowDownUp className={`ml-1 h-4 w-4 ${
                          sortConfig.direction === "asc" ? "rotate-180" : ""
                        }`} />
                      )}
                    </div>
                  </TableHead>
                  <TableHead 
                    className="cursor-pointer"
                    onClick={() => handleSort("paid_amount")}
                  >
                    <div className="flex items-center">
                      Paid Amount
                      {sortConfig.key === "paid_amount" && (
                        <ArrowDownUp className={`ml-1 h-4 w-4 ${
                          sortConfig.direction === "asc" ? "rotate-180" : ""
                        }`} />
                      )}
                    </div>
                  </TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedAndFilteredBillings.map((billing) => (
                  <TableRow key={billing.id}>
                    <TableCell className="font-medium">
                      {billing.invoice_number}
                    </TableCell>
                    <TableCell>
                      {billing.patient_name || "Unknown Patient"}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {billing.patient_type || "OPD"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {format(new Date(billing.issue_date), 'dd/MM/yyyy')}
                    </TableCell>
                    <TableCell>
                      {billing.due_date 
                        ? format(new Date(billing.due_date), 'dd/MM/yyyy')
                        : "—"}
                    </TableCell>
                    <TableCell>
                      {formatCurrency(billing.total_amount)}
                    </TableCell>
                    <TableCell>
                      {billing.paid_amount !== null
                        ? formatCurrency(billing.paid_amount)
                        : "—"}
                    </TableCell>
                    <TableCell>
                      <Badge
                        className={getStatusBadgeClass(billing.payment_status)}
                      >
                        {billing.payment_status.charAt(0).toUpperCase() + billing.payment_status.slice(1)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8 p-0">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleViewInvoice(billing)}>
                            <Eye className="mr-2 h-4 w-4" />
                            View
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleEditInvoice(billing)}>
                            <Edit className="mr-2 h-4 w-4" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleDeleteInvoice(billing)}>
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete
                          </DropdownMenuItem>
                          <DropdownMenuItem>
                            <Download className="mr-2 h-4 w-4" />
                            Download PDF
                          </DropdownMenuItem>
                          <DropdownMenuItem>
                            <Printer className="mr-2 h-4 w-4" />
                            Print
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <div className="p-8 text-center text-muted-foreground">
            {searchTerm || statusFilter || patientTypeFilter
              ? "No invoices found matching your search criteria" 
              : "No invoices found"}
          </div>
        )}
      </Card>

      {/* Create Invoice Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Create New Invoice</DialogTitle>
          </DialogHeader>
          
          <Form {...addForm}>
            <form onSubmit={addForm.handleSubmit(onAddSubmit)} className="space-y-4">
              <FormField
                control={addForm.control}
                name="patient_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Patient</FormLabel>
                    <Select 
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a patient" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {patientsLoading ? (
                          <SelectItem value="loading">Loading patients...</SelectItem>
                        ) : patients && patients.length > 0 ? (
                          patients.map((patient) => (
                            <SelectItem key={patient.id} value={patient.id}>
                              {patient.first_name} {patient.last_name} {patient.patient_type ? `(${patient.patient_type})` : ''}
                            </SelectItem>
                          ))
                        ) : (
                          <SelectItem value="none">No patients found</SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={addForm.control}
                name="invoice_number"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Invoice Number</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={addForm.control}
                  name="issue_date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Issue Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={addForm.control}
                  name="due_date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Due Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <FormField
                control={addForm.control}
                name="payment_status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Payment Status</FormLabel>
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
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="paid">Paid</SelectItem>
                        <SelectItem value="overdue">Overdue</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={addForm.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="bg-muted p-4 rounded-md">
                <h4 className="text-sm font-medium mb-2">Sample Invoice Items (Auto-generated)</h4>
                <div className="text-xs space-y-1">
                  <div className="flex justify-between">
                    <span>Consultation Fee (1 x ₹500)</span>
                    <span>₹500</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Medication (2 x ₹250, ₹50 discount)</span>
                    <span>₹450</span>
                  </div>
                  <div className="border-t pt-1 mt-1 font-medium flex justify-between">
                    <span>Total</span>
                    <span>₹950</span>
                  </div>
                </div>
              </div>
              
              <div className="flex justify-end space-x-2 pt-4">
                <Button 
                  variant="outline" 
                  type="button" 
                  onClick={() => setIsAddDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit">
                  Create Invoice
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
      
      {/* View Invoice Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="sm:max-w-[700px]">
          <DialogHeader>
            <DialogTitle>Invoice Details</DialogTitle>
          </DialogHeader>
          
          {selectedBilling ? (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="text-xl font-bold">{selectedBilling.invoice_number}</h3>
                  <p className="text-muted-foreground">
                    Issued: {format(new Date(selectedBilling.issue_date), 'dd/MM/yyyy')}
                  </p>
                </div>
                <Badge className={getStatusBadgeClass(selectedBilling.payment_status)}>
                  {selectedBilling.payment_status.charAt(0).toUpperCase() + selectedBilling.payment_status.slice(1)}
                </Badge>
              </div>
              
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-medium text-sm mb-1">Patient Information</h4>
                  <p className="text-sm">{selectedBilling.patient_name}</p>
                  <p className="text-sm text-muted-foreground">Type: {selectedBilling.patient_type || "OPD"}</p>
                </div>
                <div>
                  <h4 className="font-medium text-sm mb-1">Payment Details</h4>
                  <p className="text-sm">
                    Due Date: {selectedBilling.due_date 
                      ? format(new Date(selectedBilling.due_date), 'dd/MM/yyyy')
                      : "Not specified"}
                  </p>
                  <p className="text-sm">
                    Payment Method: {selectedBilling.payment_method || "Not specified"}
                  </p>
                  {selectedBilling.payment_date && (
                    <p className="text-sm">
                      Payment Date: {format(new Date(selectedBilling.payment_date), 'dd/MM/yyyy')}
                    </p>
                  )}
                </div>
              </div>
              
              <div>
                <h4 className="font-medium mb-2">Items</h4>
                <div className="bg-muted/50 rounded-md">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Description</TableHead>
                        <TableHead>Quantity</TableHead>
                        <TableHead>Unit Price</TableHead>
                        <TableHead>Discount</TableHead>
                        <TableHead className="text-right">Total</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {billingItems.length > 0 ? (
                        billingItems.map((item) => (
                          <TableRow key={item.id}>
                            <TableCell>{item.item_description}</TableCell>
                            <TableCell>{item.quantity}</TableCell>
                            <TableCell>{formatCurrency(item.unit_price)}</TableCell>
                            <TableCell>{formatCurrency(item.discount)}</TableCell>
                            <TableCell className="text-right font-medium">
                              {formatCurrency(item.total_price)}
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center py-4 text-muted-foreground">
                            No items found for this invoice
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
              
              <div className="flex flex-col space-y-1 items-end">
                <div className="flex w-1/2 justify-between">
                  <span className="font-medium">Total Amount:</span>
                  <span>{formatCurrency(selectedBilling.total_amount)}</span>
                </div>
                <div className="flex w-1/2 justify-between">
                  <span className="font-medium">Paid Amount:</span>
                  <span>
                    {selectedBilling.paid_amount !== null
                      ? formatCurrency(selectedBilling.paid_amount)
                      : "₹0.00"}
                  </span>
                </div>
                {selectedBilling.payment_status !== "paid" && (
                  <div className="flex w-1/2 justify-between text-red-500">
                    <span className="font-medium">Balance Due:</span>
                    <span>
                      {formatCurrency(
                        selectedBilling.total_amount - 
                        (selectedBilling.paid_amount || 0)
                      )}
                    </span>
                  </div>
                )}
              </div>
              
              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={() => setIsViewDialogOpen(false)}>
                  Close
                </Button>
                <Button variant="outline">
                  <Download className="mr-2 h-4 w-4" />
                  Download PDF
                </Button>
                <Button variant="outline">
                  <Printer className="mr-2 h-4 w-4" />
                  Print
                </Button>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center">
              <p>Loading invoice details...</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
      
      {/* Edit Invoice Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Edit Invoice</DialogTitle>
          </DialogHeader>
          
          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit(onEditSubmit)} className="space-y-4">
              <FormField
                control={editForm.control}
                name="invoice_number"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Invoice Number</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={editForm.control}
                  name="issue_date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Issue Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={editForm.control}
                  name="due_date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Due Date</FormLabel>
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
                  name="payment_status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Payment Status</FormLabel>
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
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="paid">Paid</SelectItem>
                          <SelectItem value="overdue">Overdue</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={editForm.control}
                  name="payment_method"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Payment Method</FormLabel>
                      <Select 
                        onValueChange={field.onChange}
                        defaultValue={field.value || ""}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select method" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="">None</SelectItem>
                          <SelectItem value="cash">Cash</SelectItem>
                          <SelectItem value="card">Credit Card</SelectItem>
                          <SelectItem value="upi">UPI</SelectItem>
                          <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={editForm.control}
                  name="total_amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Total Amount</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={editForm.control}
                  name="paid_amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Paid Amount</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <FormField
                control={editForm.control}
                name="payment_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Payment Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={editForm.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="flex justify-end space-x-2 pt-4">
                <Button 
                  variant="outline" 
                  type="button"
                  onClick={() => setIsEditDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit">
                  Update Invoice
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
      
      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete invoice {selectedBilling?.invoice_number}.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-red-600 hover:bg-red-700">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppLayout>
  );
}

export default BillingPage;
