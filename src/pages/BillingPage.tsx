
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PlusCircle, FileText, ArrowDownUp, Filter } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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
} from "@/components/ui/dropdown-menu";

type Billing = {
  id: string;
  patient_id: string;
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

function BillingPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [sortConfig, setSortConfig] = useState({
    key: "issue_date",
    direction: "desc",
  });

  const { data: billings, isLoading } = useQuery({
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
        };
      });

      return billingsWithPatientNames as Billing[];
    },
  });

  const handleSort = (key: string) => {
    const direction = 
      sortConfig.key === key && sortConfig.direction === "asc" ? "desc" : "asc";
    setSortConfig({ key, direction });
  };

  // Filter and sort billings
  const sortedAndFilteredBillings = billings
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

      return matchesSearch && matchesStatus;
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

  return (
    <AppLayout>
      <PageHeader title="Billing" subtitle="Manage patient bills and payments" />
      
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-6 gap-4">
        <div className="flex items-center gap-2 w-full md:w-auto">
          <Input 
            placeholder="Search invoices..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full md:w-[300px]"
          />
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon">
                <Filter className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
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
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        
        <Button onClick={() => setIsAddDialogOpen(true)}>
          <PlusCircle className="mr-2 h-4 w-4" />
          Create Invoice
        </Button>
      </div>
      
      <Card>
        {isLoading ? (
          <div className="p-8 flex justify-center">Loading billing data...</div>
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
                      {format(new Date(billing.issue_date), 'dd/MM/yyyy')}
                    </TableCell>
                    <TableCell>
                      {billing.due_date 
                        ? format(new Date(billing.due_date), 'dd/MM/yyyy')
                        : "—"}
                    </TableCell>
                    <TableCell>
                      ₹{billing.total_amount.toFixed(2)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        className={
                          billing.payment_status === "paid"
                            ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300"
                            : billing.payment_status === "overdue"
                            ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300"
                            : "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300"
                        }
                      >
                        {billing.payment_status.charAt(0).toUpperCase() + billing.payment_status.slice(1)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" className="h-8">
                        <FileText className="h-4 w-4 mr-2" />
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <div className="p-8 text-center text-muted-foreground">
            {searchTerm || statusFilter 
              ? "No invoices found matching your search criteria" 
              : "No invoices found"}
          </div>
        )}
      </Card>

      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Create New Invoice</DialogTitle>
          </DialogHeader>
          
          <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-md text-yellow-800 dark:text-yellow-200 text-sm">
            Invoice creation functionality will be implemented in the next phase.
          </div>
          
          <div className="space-y-4">
            <div className="flex flex-col space-y-1.5">
              <label className="text-sm font-medium">Patient</label>
              <Select disabled>
                <SelectTrigger>
                  <SelectValue placeholder="Select patient" />
                </SelectTrigger>
              </Select>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col space-y-1.5">
                <label className="text-sm font-medium">Issue Date</label>
                <Input type="date" disabled />
              </div>
              <div className="flex flex-col space-y-1.5">
                <label className="text-sm font-medium">Due Date</label>
                <Input type="date" disabled />
              </div>
            </div>
            
            <div className="flex justify-end space-x-2 pt-4">
              <Button variant="outline" type="button" onClick={() => setIsAddDialogOpen(false)}>
                Cancel
              </Button>
              <Button disabled>
                Create Invoice
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}

export default BillingPage;
