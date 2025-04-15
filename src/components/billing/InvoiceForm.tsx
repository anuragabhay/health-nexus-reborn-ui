
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { format } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { CalendarIcon, ChevronLeft } from "lucide-react";
import { BillingItemsEditor, BillingItem } from "./BillingItemsEditor";

interface Patient {
  id: string;
  first_name: string;
  last_name: string;
}

// Schema for invoice form
const invoiceFormSchema = z.object({
  patient_id: z.string().min(1, "Patient is required"),
  invoice_number: z.string().min(1, "Invoice number is required"),
  issue_date: z.date({
    required_error: "Issue date is required",
  }),
  due_date: z.date().optional().nullable(),
  payment_status: z.string().default("pending"),
  payment_method: z.string().optional().nullable(),
  payment_date: z.date().optional().nullable(),
  paid_amount: z.coerce.number().min(0, "Paid amount must be a valid number").default(0),
  notes: z.string().optional().nullable(),
});

type InvoiceFormValues = z.infer<typeof invoiceFormSchema>;

interface InvoiceFormProps {
  onCancel: () => void;
  onSuccess: () => void;
  invoice?: any; // Optional existing invoice to edit
}

export function InvoiceForm({ onCancel, onSuccess, invoice }: InvoiceFormProps) {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [billingItems, setBillingItems] = useState<BillingItem[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(true);
  
  const { toast } = useToast();

  // Initialize form with default values or existing invoice data
  const form = useForm<InvoiceFormValues>({
    resolver: zodResolver(invoiceFormSchema),
    defaultValues: {
      patient_id: invoice?.patient_id || "",
      invoice_number: invoice?.invoice_number || `INV-${Math.floor(Math.random() * 10000)}`,
      issue_date: invoice?.issue_date ? new Date(invoice.issue_date) : new Date(),
      due_date: invoice?.due_date ? new Date(invoice.due_date) : null,
      payment_status: invoice?.payment_status || "pending",
      payment_method: invoice?.payment_method || null,
      payment_date: invoice?.payment_date ? new Date(invoice.payment_date) : null,
      paid_amount: invoice?.paid_amount || 0,
      notes: invoice?.notes || "",
    },
  });

  const paymentStatus = form.watch('payment_status');

  useEffect(() => {
    const fetchFormData = async () => {
      setIsLoadingData(true);
      try {
        // Fetch patients
        const { data: patientsData, error: patientsError } = await supabase
          .from('patients')
          .select('id, first_name, last_name')
          .order('last_name');
        
        if (patientsError) throw patientsError;
        setPatients(patientsData || []);
        
        // If editing, fetch billing items
        if (invoice?.id) {
          const { data: itemsData, error: itemsError } = await supabase
            .from('billing_items')
            .select('*')
            .eq('billing_id', invoice.id);
          
          if (itemsError) throw itemsError;
          setBillingItems(itemsData || []);
        }
      } catch (error) {
        console.error("Error loading form data:", error);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to load necessary data. Please try again."
        });
      } finally {
        setIsLoadingData(false);
      }
    };
    
    fetchFormData();
  }, []);

  const onSubmit = async (data: InvoiceFormValues) => {
    if (billingItems.length === 0) {
      toast({
        variant: "destructive",
        title: "No Items",
        description: "Please add at least one item to the invoice."
      });
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      const totalAmount = billingItems.reduce((sum, item) => sum + item.total_price, 0);
      const invoiceData = {
        ...data,
        issue_date: data.issue_date.toISOString(),
        due_date: data.due_date ? data.due_date.toISOString() : null,
        payment_date: data.payment_date ? data.payment_date.toISOString() : null,
        total_amount: totalAmount,
        patient_id: data.patient_id,
        invoice_number: data.invoice_number
      };
      
      let invoiceId: string;
      
      if (invoice?.id) {
        // Update existing invoice
        const { error } = await supabase
          .from('billings')
          .update(invoiceData)
          .eq('id', invoice.id);
        
        if (error) throw error;
        invoiceId = invoice.id;
        
        // Delete existing items to replace with new ones
        const { error: deleteError } = await supabase
          .from('billing_items')
          .delete()
          .eq('billing_id', invoice.id);
        
        if (deleteError) throw deleteError;
      } else {
        // Create new invoice
        const { data: newInvoice, error } = await supabase
          .from('billings')
          .insert([invoiceData])
          .select();
        
        if (error) throw error;
        if (!newInvoice || newInvoice.length === 0) {
          throw new Error("Failed to create invoice");
        }
        
        invoiceId = newInvoice[0].id;
      }
      
      // Add all billing items
      const invoiceItems = billingItems.map(item => ({
        ...item,
        billing_id: invoiceId
      }));
      
      const { error: itemsError } = await supabase
        .from('billing_items')
        .insert(invoiceItems);
      
      if (itemsError) throw itemsError;
      
      toast({
        title: invoice ? "Invoice Updated" : "Invoice Created",
        description: `Invoice has been ${invoice ? "updated" : "created"} successfully.`
      });
      
      onSuccess();
    } catch (error) {
      console.error("Error saving invoice:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: `Failed to ${invoice ? "update" : "create"} invoice. Please try again.`
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center">
        <Button 
          variant="ghost" 
          className="p-0 h-8 w-8 mr-2" 
          onClick={onCancel}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <h2 className="text-2xl font-bold">{invoice ? "Edit Invoice" : "New Invoice"}</h2>
      </div>
      
      {isLoadingData ? (
        <div className="flex justify-center items-center py-10">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Invoice Details</CardTitle>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="patient_id"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Patient</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select patient" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {patients.map((patient) => (
                                <SelectItem key={patient.id} value={patient.id}>
                                  {patient.first_name} {patient.last_name}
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
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <FormField
                      control={form.control}
                      name="issue_date"
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>Issue Date</FormLabel>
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
                      name="due_date"
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>Due Date</FormLabel>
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
                                selected={field.value || undefined}
                                onSelect={field.onChange}
                                disabled={(date) =>
                                  date < new Date()
                                }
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
                      name="payment_status"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Payment Status</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select status" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="pending">Pending</SelectItem>
                              <SelectItem value="partial">Partially Paid</SelectItem>
                              <SelectItem value="paid">Paid</SelectItem>
                              <SelectItem value="cancelled">Cancelled</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  {(paymentStatus === 'paid' || paymentStatus === 'partial') && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <FormField
                        control={form.control}
                        name="payment_method"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Payment Method</FormLabel>
                            <Select 
                              onValueChange={field.onChange} 
                              defaultValue={field.value || undefined}
                            >
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select method" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="cash">Cash</SelectItem>
                                <SelectItem value="credit_card">Credit Card</SelectItem>
                                <SelectItem value="debit_card">Debit Card</SelectItem>
                                <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                                <SelectItem value="check">Check</SelectItem>
                                <SelectItem value="insurance">Insurance</SelectItem>
                                <SelectItem value="other">Other</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="payment_date"
                        render={({ field }) => (
                          <FormItem className="flex flex-col">
                            <FormLabel>Payment Date</FormLabel>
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
                                  selected={field.value || undefined}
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
                        name="paid_amount"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Paid Amount</FormLabel>
                            <FormControl>
                              <Input 
                                type="number" 
                                min="0" 
                                step="0.01" 
                                placeholder="0.00" 
                                {...field} 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  )}

                  <FormField
                    control={form.control}
                    name="notes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Notes</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Additional notes for this invoice..." 
                            className="min-h-[80px]" 
                            {...field} 
                            value={field.value || ""}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <BillingItemsEditor 
                    items={billingItems}
                    onChange={setBillingItems}
                    patientId={form.watch('patient_id')}
                  />

                  <div className="flex justify-end space-x-4 pt-4">
                    <Button type="button" variant="outline" onClick={onCancel}>
                      Cancel
                    </Button>
                    <Button type="submit" disabled={isSubmitting}>
                      {isSubmitting ? "Saving..." : invoice ? "Update Invoice" : "Create Invoice"}
                    </Button>
                  </div>
                </form>
              </Form>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
