
import { useState } from "react";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface PharmacyRequestFormProps {
  itemId: string;
  itemName: string;
  onCancel: () => void;
}

export function PharmacyRequestForm({ itemId, itemName, onCancel }: PharmacyRequestFormProps) {
  const [quantity, setQuantity] = useState<number>(1);
  const [notes, setNotes] = useState<string>("");
  
  const queryClient = useQueryClient();
  
  // Use the create_inventory_request function from Supabase
  const requestMutation = useMutation({
    mutationFn: async () => {
      // Call the create_inventory_request function
      const { data, error } = await supabase.rpc('create_inventory_request', {
        p_item_id: itemId,
        p_quantity: quantity,
        p_notes: notes
      });
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast.success(`Request for ${itemName} submitted successfully`);
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      onCancel(); // Close the form
    },
    onError: (error) => {
      console.error("Error requesting inventory item:", error);
      toast.error("Failed to submit inventory request");
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (quantity <= 0) {
      toast.error("Quantity must be greater than zero");
      return;
    }
    
    requestMutation.mutate();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Request {itemName}</CardTitle>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="quantity">Quantity</Label>
            <Input
              id="quantity"
              type="number"
              min="1"
              value={quantity}
              onChange={(e) => setQuantity(parseInt(e.target.value))}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="notes">Notes (Optional)</Label>
            <Textarea
              id="notes"
              placeholder="Add any special instructions or notes about this request"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </CardContent>
        <CardFooter className="flex justify-between">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={requestMutation.isPending}>
            {requestMutation.isPending ? "Submitting..." : "Submit Request"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
