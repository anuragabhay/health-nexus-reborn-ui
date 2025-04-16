
import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PlusCircle, FileText, Search, Filter, RefreshCcw, AlertTriangle, CheckCircle, Loader2 } from "lucide-react";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { Textarea } from "@/components/ui/textarea";
import { BillingItemsEditor, BillingItem } from "@/components/billing/BillingItemsEditor";
import { format } from "date-fns";

type PharmacyInventoryRequest = {
  id: string;
  item_id: string;
  item_name: string;
  quantity_requested: number;
  status: string;
  notes: string | null;
  request_date: string;
  approved_date: string | null;
  fulfilled_date: string | null;
};

export function PharmacyRequestsList() {
  const [requests, setRequests] = useState<PharmacyInventoryRequest[]>([]);
  const [selectedRequest, setSelectedRequest] = useState<PharmacyInventoryRequest | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["pharmacy-requests"],
    queryFn: async () => {
      try {
        const { data, error } = await supabase.rpc('get_pharmacy_inventory_requests');

        if (error) {
          console.error("Error fetching pharmacy requests:", error);
          throw new Error(`Failed to fetch pharmacy requests: ${error.message}`);
        }

        return data as PharmacyInventoryRequest[];
      } catch (err) {
        console.error("Error in pharmacy requests query:", err);
        throw err;
      }
    },
  });

  useEffect(() => {
    if (data) {
      setRequests(data);
    }
  }, [data]);

  const updateRequestStatus = async (id: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from("pharmacy_inventory_requests")
        .update({ 
          status: newStatus, 
          [newStatus === 'approved' ? 'approved_date' : 'fulfilled_date']: new Date().toISOString() 
        })
        .eq("id", id);

      if (error) {
        console.error(`Error updating request status to ${newStatus}:`, error);
        throw new Error(`Failed to update request status to ${newStatus}: ${error.message}`);
      }
    } catch (err) {
      console.error(`Error in updateRequestStatus for ${newStatus}:`, err);
      throw err;
    }
  };

  const approveMutation = useMutation({
    mutationFn: (id: string) => updateRequestStatus(id, "approved"),
    onSuccess: () => {
      toast.success("Request approved successfully");
      queryClient.invalidateQueries({ queryKey: ["pharmacy-requests"] });
      queryClient.invalidateQueries({ queryKey: ["pharmacy-requests-count"] });
      setIsDialogOpen(false);
    },
    onError: (error: any) => {
      console.error("Error approving request:", error);
      toast.error("Failed to approve request");
    },
  });

  const fulfillMutation = useMutation({
    mutationFn: (id: string) => updateRequestStatus(id, "fulfilled"),
    onSuccess: () => {
      toast.success("Request fulfilled successfully");
      queryClient.invalidateQueries({ queryKey: ["pharmacy-requests"] });
      queryClient.invalidateQueries({ queryKey: ["pharmacy-requests-count"] });
      setIsDialogOpen(false);
    },
    onError: (error: any) => {
      console.error("Error fulfilling request:", error);
      toast.error("Failed to fulfill request");
    },
  });

  const handleApprove = async () => {
    if (selectedRequest) {
      approveMutation.mutate(selectedRequest.id);
    }
  };

  const handleFulfill = async () => {
    if (selectedRequest) {
      fulfillMutation.mutate(selectedRequest.id);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "requested":
        return "bg-blue-500/10 text-blue-500";
      case "approved":
        return "bg-green-500/10 text-green-500";
      case "fulfilled":
        return "bg-purple-500/10 text-purple-500";
      case "rejected":
        return "bg-red-500/10 text-red-500";
      default:
        return "bg-gray-500/10 text-gray-500";
    }
  };

  if (isLoading) {
    return (
      <div className="text-center py-10">
        <RefreshCcw className="mx-auto h-8 w-8 animate-spin text-primary" />
        <p className="mt-2 text-sm text-muted-foreground">Loading requests...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-10 text-red-500">
        <AlertTriangle className="mx-auto h-8 w-8" />
        <p className="mt-2">Error loading requests</p>
        <p className="text-sm text-muted-foreground mt-1">
          {error instanceof Error ? error.message : "Unknown error occurred"}
        </p>
        <Button variant="outline" className="mt-2" onClick={() => refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  if (!requests || requests.length === 0) {
    return (
      <div className="text-center py-10">
        <p className="text-muted-foreground">No medication requests found</p>
      </div>
    );
  }

  return (
    <div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Item</TableHead>
            <TableHead>Quantity</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Request Date</TableHead>
            <TableHead>Notes</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {requests.map((request) => (
            <TableRow key={request.id}>
              <TableCell className="font-medium">{request.item_name}</TableCell>
              <TableCell>{request.quantity_requested}</TableCell>
              <TableCell>
                <Badge className={getStatusColor(request.status)}>
                  {request.status}
                </Badge>
              </TableCell>
              <TableCell>
                {new Date(request.request_date).toLocaleDateString()}
              </TableCell>
              <TableCell>{request.notes || "—"}</TableCell>
              <TableCell className="text-right">
                {request.status === "requested" && (
                  <div className="flex justify-end space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedRequest(request);
                        setIsDialogOpen(true);
                      }}
                    >
                      Review
                    </Button>
                  </div>
                )}
                {request.status !== "requested" && (
                  <CheckCircle className="h-5 w-5 text-green-500 mx-auto" />
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request Details</DialogTitle>
            <DialogTitle className="text-sm font-normal text-muted-foreground">
              Review the request for {selectedRequest?.item_name} and take action.
            </DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <label htmlFor="item" className="text-right font-medium">
                Item
              </label>
              <Input
                type="text"
                id="item"
                value={selectedRequest?.item_name || ""}
                className="col-span-3"
                readOnly
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <label htmlFor="quantity" className="text-right font-medium">
                Quantity
              </label>
              <Input
                type="text"
                id="quantity"
                value={selectedRequest?.quantity_requested?.toString() || ""}
                className="col-span-3"
                readOnly
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <label htmlFor="notes" className="text-right font-medium">
                Notes
              </label>
              <Input
                type="text"
                id="notes"
                value={selectedRequest?.notes || "N/A"}
                className="col-span-3"
                readOnly
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Cancel
            </Button>
            {selectedRequest?.status === "requested" && (
              <>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleApprove}
                  disabled={approveMutation.isPending}
                >
                  {approveMutation.isPending ? (
                    <>
                      Approving <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                    </>
                  ) : (
                    "Approve"
                  )}
                </Button>
                <Button
                  type="button"
                  onClick={handleFulfill}
                  disabled={fulfillMutation.isPending}
                >
                  {fulfillMutation.isPending ? (
                    <>
                      Fulfilling <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                    </>
                  ) : (
                    "Fulfill"
                  )}
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
