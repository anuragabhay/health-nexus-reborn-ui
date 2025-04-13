
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CalendarClock, FileText, RefreshCcw } from "lucide-react";
import { format } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";

interface InventoryRequest {
  id: string;
  item_id: string;
  item_name: string;
  quantity_requested: number;
  status: string;
  notes: string | null;
  request_date: string;
  approved_date: string | null;
  fulfilled_date: string | null;
}

export function PharmacyRequestsList() {
  const [viewMode, setViewMode] = useState<"all" | "pending">("all");
  
  const { data: requests, isLoading, error, refetch } = useQuery({
    queryKey: ["pharmacy-requests"],
    queryFn: async () => {
      // Use the get_pharmacy_inventory_requests function
      const { data, error } = await supabase.rpc('get_pharmacy_inventory_requests');
      
      if (error) throw error;
      return data as InventoryRequest[];
    }
  });
  
  const filteredRequests = requests ? (
    viewMode === "all" 
      ? requests 
      : requests.filter(req => req.status === "requested")
  ) : [];

  const getStatusBadge = (status: string) => {
    switch (status.toLowerCase()) {
      case "requested":
        return <Badge variant="outline" className="bg-blue-500/10 text-blue-500">Requested</Badge>;
      case "approved":
        return <Badge variant="outline" className="bg-amber-500/10 text-amber-500">Approved</Badge>;
      case "fulfilled":
        return <Badge variant="outline" className="bg-green-500/10 text-green-500">Fulfilled</Badge>;
      case "rejected":
        return <Badge variant="outline" className="bg-red-500/10 text-red-500">Rejected</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (error) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center text-red-500">
            <p>Error loading inventory requests</p>
            <Button variant="outline" className="mt-2" onClick={() => refetch()}>
              <RefreshCcw className="mr-2 h-4 w-4" />
              Try Again
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Medication Requests</CardTitle>
          <CardDescription>View and manage pharmacy inventory requests</CardDescription>
        </div>
        <div className="flex gap-2">
          <Button
            variant={viewMode === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => setViewMode("all")}
          >
            All
          </Button>
          <Button
            variant={viewMode === "pending" ? "default" : "outline"}
            size="sm"
            onClick={() => setViewMode("pending")}
          >
            Pending
          </Button>
          <Button variant="outline" size="icon" onClick={() => refetch()}>
            <RefreshCcw className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <FileText className="mx-auto h-8 w-8 opacity-50" />
            <p className="mt-2">No requests found</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead>Quantity</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Request Date</TableHead>
                <TableHead>Notes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredRequests.map((request) => (
                <TableRow key={request.id}>
                  <TableCell className="font-medium">{request.item_name}</TableCell>
                  <TableCell>{request.quantity_requested}</TableCell>
                  <TableCell>{getStatusBadge(request.status)}</TableCell>
                  <TableCell>
                    <div className="flex items-center">
                      <CalendarClock className="mr-2 h-4 w-4 text-muted-foreground" />
                      {request.request_date ? format(new Date(request.request_date), "MMM d, yyyy") : "N/A"}
                    </div>
                  </TableCell>
                  <TableCell className="max-w-xs truncate">{request.notes || "No notes"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
