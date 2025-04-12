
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

  const opd = "OPD";
  const ipd = "IPD";
  const emergency = "Emergency";

  const opdBillings = billings?.filter(billing => billing.patients?.patient_type === opd);
  const ipdBillings = billings?.filter(billing => billing.patients?.patient_type === ipd);
  const emergencyBillings = billings?.filter(billing => billing.patients?.patient_type === emergency);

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

  const renderBillingsTable = (billingsData: any[]) => {
    return (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Invoice #</TableHead>
            <TableHead>Patient</TableHead>
            <TableHead>Patient Type</TableHead>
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
                <Badge variant="outline" className={
                  billing.patients?.patient_type === ipd 
                    ? 'bg-blue-100 text-blue-800 border-blue-300' 
                    : billing.patients?.patient_type === emergency
                    ? 'bg-red-100 text-red-800 border-red-300'
                    : 'bg-green-100 text-green-800 border-green-300'
                }>
                  {billing.patients?.patient_type || "OPD"}
                </Badge>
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
      <div className="flex justify-end">
        <Button onClick={() => setIsAddDialogOpen(true)}>New Billing</Button>
      </div>

      <Card>
        <div className="p-1">
          <div className="tabs tabs-boxed">
            <div className="tabs" role="tablist">
              <Button
                variant="ghost"
                data-tab="opd"
                role="tab"
                className="mr-2"
              >
                OPD
              </Button>
              <Button
                variant="ghost"
                data-tab="ipd"
                role="tab"
                className="mr-2"
              >
                IPD
              </Button>
              <Button
                variant="ghost"
                data-tab="emergency"
                role="tab"
              >
                Emergency
              </Button>
            </div>
          </div>

          <div className="mt-4" data-active-content>
            {billingsLoading ? (
              <div className="p-8 text-center">Loading billings...</div>
            ) : (
              <div className="space-y-6">
                <div data-tab-content="opd">
                  <h3 className="text-lg font-semibold mb-4">OPD Billings</h3>
                  {renderBillingsTable(opdBillings || [])}
                </div>
                <div data-tab-content="ipd">
                  <h3 className="text-lg font-semibold mb-4">IPD Billings</h3>
                  {renderBillingsTable(ipdBillings || [])}
                </div>
                <div data-tab-content="emergency">
                  <h3 className="text-lg font-semibold mb-4">Emergency Billings</h3>
                  {renderBillingsTable(emergencyBillings || [])}
                </div>
              </div>
            )}
          </div>
        </div>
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
                      onValueChange={(value) => {
                        field.onChange(value);
                        setSelectedPatient(value);
                      }}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a patient" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {patients?.map(patient => (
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
