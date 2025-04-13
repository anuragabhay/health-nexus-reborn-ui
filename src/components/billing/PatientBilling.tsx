
import { useState } from "react";
import {
  Clipboard,
  DollarSign,
  User,
  FileText,
  Calendar,
  Check,
  X,
  FileBarChart,
  MoreHorizontal,
  Search,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { useForm } from "react-hook-form";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type Patient = {
  id: string;
  first_name: string;
  last_name: string;
  patient_type: string;
};

export function PatientBilling() {
  const queryClient = useQueryClient();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<string>("");
  const [selectedPatientType, setSelectedPatientType] = useState<string>("OPD");
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("opd");

  // Fetch patients
  const { data: patients, isLoading: patientsLoading } = useQuery({
    queryKey: ["patients"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("patients")
        .select("id, first_name, last_name, patient_type")
        .order("first_name", { ascending: true });

      if (error) {
        toast.error("Failed to fetch patients");
        throw error;
      }

      return data as Patient[];
    },
  });

  // Fetch billings
  const { data: billings, isLoading: billingsLoading } = useQuery({
    queryKey: ["billings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("billings")
        .select(`
          *,
          patients:patient_id (first_name, last_name, patient_type)
        `)
        .order("issue_date", { ascending: false });

      if (error) {
        toast.error("Failed to fetch billings");
        throw error;
      }

      return data;
    },
  });

  // Create billing mutation
  const createBilling = useMutation({
    mutationFn: async (data: any) => {
      const invoiceNumber = `INV-${Date.now()}`;
      
      const { error } = await supabase
        .from("billings")
        .insert({
          patient_id: data.patient_id,
          invoice_number: invoiceNumber,
          total_amount: data.total_amount,
          issue_date: new Date().toISOString(),
          due_date: data.due_date,
          payment_status: "pending",
          payment_method: data.payment_method,
          notes: data.notes,
        });

      if (error) {
        toast.error("Failed to create billing");
        throw error;
      }
    },
    onSuccess: () => {
      toast.success("Billing created successfully");
      queryClient.invalidateQueries({ queryKey: ["billings"] });
      setIsAddDialogOpen(false);
      form.reset();
    },
    onError: (error) => {
      console.error("Error creating billing:", error);
    }
  });

  const form = useForm({
    defaultValues: {
      patient_id: "",
      total_amount: "",
      due_date: "",
      payment_method: "none",
      notes: "",
    },
  });

  const onSubmit = (data: any) => {
    createBilling.mutate(data);
  };

  // Handle patient selection
  const handlePatientChange = (patientId: string) => {
    const patient = patients?.find(p => p.id === patientId);
    if (patient) {
      setSelectedPatient(patientId);
      setSelectedPatientType(patient.patient_type);
      form.setValue("patient_id", patientId);
    }
  };

  // Filter patients by search term and type
  const filteredPatients = patients?.filter(patient => {
    const searchMatch = searchTerm 
      ? `${patient.first_name} ${patient.last_name}`.toLowerCase().includes(searchTerm.toLowerCase())
      : true;
    return searchMatch;
  });

  // Filter billings by patient type
  const opdBillings = billings?.filter(billing => billing.patients?.patient_type === "OPD");
  const ipdBillings = billings?.filter(billing => billing.patients?.patient_type === "IPD");
  const emergencyBillings = billings?.filter(billing => billing.patients?.patient_type === "Emergency");

  const getPaymentStatusColor = (status: string) => {
    switch (status) {
      case "paid":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
      case "pending":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
      case "overdue":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300";
    }
  };

  const getPatientTypeColor = (type: string) => {
    switch (type) {
      case "IPD":
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case "Emergency":
        return 'bg-red-100 text-red-800 border-red-300';
      default:
        return 'bg-green-100 text-green-800 border-green-300';
    }
  };

  const renderBillingsTable = (billingsData: any[]) => {
    return (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Invoice #</TableHead>
            <TableHead>Patient</TableHead>
            <TableHead>Issue Date</TableHead>
            <TableHead>Due Date</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Payment Method</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {billingsData && billingsData.map((billing) => (
            <TableRow key={billing.id}>
              <TableCell className="font-medium">{billing.invoice_number}</TableCell>
              <TableCell>
                {billing.patients?.first_name} {billing.patients?.last_name}
              </TableCell>
              <TableCell>
                {billing.issue_date && format(new Date(billing.issue_date), "MMM d, yyyy")}
              </TableCell>
              <TableCell>
                {billing.due_date && format(new Date(billing.due_date), "MMM d, yyyy")}
              </TableCell>
              <TableCell>₹{billing.total_amount}</TableCell>
              <TableCell>
                <Badge variant="outline" className={getPaymentStatusColor(billing.payment_status)}>
                  {billing.payment_status.charAt(0).toUpperCase() + billing.payment_status.slice(1)}
                </Badge>
              </TableCell>
              <TableCell>{billing.payment_method || "Not Specified"}</TableCell>
            </TableRow>
          ))}
          {(!billingsData || billingsData.length === 0) && (
            <TableRow>
              <TableCell colSpan={8} className="text-center py-4">No billings found</TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search billings..." 
            className="pl-8"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <Button onClick={() => setIsAddDialogOpen(true)}>New Billing</Button>
      </div>

      <Card>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="w-full grid grid-cols-3">
            <TabsTrigger value="opd">OPD</TabsTrigger>
            <TabsTrigger value="ipd">IPD</TabsTrigger>
            <TabsTrigger value="emergency">Emergency</TabsTrigger>
          </TabsList>
          
          <TabsContent value="opd" className="p-4">
            <h3 className="text-lg font-semibold mb-4">OPD Billings</h3>
            {billingsLoading ? (
              <div className="p-8 text-center">Loading billings...</div>
            ) : (
              renderBillingsTable(opdBillings || [])
            )}
          </TabsContent>
          
          <TabsContent value="ipd" className="p-4">
            <h3 className="text-lg font-semibold mb-4">IPD Billings</h3>
            {billingsLoading ? (
              <div className="p-8 text-center">Loading billings...</div>
            ) : (
              renderBillingsTable(ipdBillings || [])
            )}
          </TabsContent>
          
          <TabsContent value="emergency" className="p-4">
            <h3 className="text-lg font-semibold mb-4">Emergency Billings</h3>
            {billingsLoading ? (
              <div className="p-8 text-center">Loading billings...</div>
            ) : (
              renderBillingsTable(emergencyBillings || [])
            )}
          </TabsContent>
        </Tabs>
      </Card>

      {/* Add Billing Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Create New Billing</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="patient_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Patient</FormLabel>
                    <Select
                      value={field.value}
                      onValueChange={handlePatientChange}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a patient" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {filteredPatients?.map(patient => (
                          <SelectItem key={patient.id} value={patient.id}>
                            {patient.first_name} {patient.last_name} ({patient.patient_type})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {selectedPatient && (
                <div className="flex items-center gap-2">
                  <span>Patient Type:</span>
                  <Badge variant="outline" className={getPatientTypeColor(selectedPatientType)}>
                    {selectedPatientType}
                  </Badge>
                </div>
              )}

              <FormField
                control={form.control}
                name="total_amount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Total Amount (₹)</FormLabel>
                    <FormControl>
                      <Input type="number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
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

              <FormField
                control={form.control}
                name="payment_method"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Payment Method</FormLabel>
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select payment method" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none">Not Specified</SelectItem>
                        <SelectItem value="cash">Cash</SelectItem>
                        <SelectItem value="credit_card">Credit Card</SelectItem>
                        <SelectItem value="debit_card">Debit Card</SelectItem>
                        <SelectItem value="insurance">Insurance</SelectItem>
                        <SelectItem value="online_payment">Online Payment</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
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

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createBilling.isPending}>
                  {createBilling.isPending ? "Creating..." : "Create Billing"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
