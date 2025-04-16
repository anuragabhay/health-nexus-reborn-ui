import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PlusCircle, Trash2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";

export interface BillingItem {
  item_type: string;
  item_description: string;
  unit_price: number;
  quantity: number;
  discount: number;
  total_price: number;
  item_id?: string;
}

interface PrescriptionItemType {
  id: string;
  medication_name: string;
  medication_id: string;
  quantity: number;
  dosage: string;
  frequency: string;
  duration: string;
}

interface BillingItemsEditorProps {
  items: BillingItem[];
  onChange: (items: BillingItem[]) => void;
  onItemsUpdate?: (items: BillingItem[]) => void;
  patientId?: string;
  availableItems?: BillingItem[];
  showItemSelector?: boolean;
}

export function BillingItemsEditor({ 
  items, 
  onChange, 
  patientId, 
  availableItems, 
  showItemSelector = false, 
  onItemsUpdate 
}: BillingItemsEditorProps) {
  const [billingItems, setBillingItems] = useState<BillingItem[]>(items);
  const [showPrescriptionDialog, setShowPrescriptionDialog] = useState(false);
  const { toast } = useToast();

  // Fetch prescriptions for the patient if patientId is provided
  const { data: prescriptions } = useQuery({
    queryKey: ["patient-prescriptions", patientId],
    queryFn: async () => {
      if (!patientId) return [];

      const { data, error } = await supabase
        .from("prescriptions")
        .select(`
          id, 
          prescription_date,
          status,
          doctor_id,
          diagnosis,
          doctors:doctor_id(name)
        `)
        .eq("patient_id", patientId)
        .eq("status", "active")
        .order("prescription_date", { ascending: false });

      if (error) {
        console.error("Error fetching prescriptions:", error);
        return [];
      }

      return data;
    },
    enabled: !!patientId,
  });

  // Fetch prescription items when a prescription is selected
  const [selectedPrescriptionId, setSelectedPrescriptionId] = useState<string | null>(null);
  const { data: prescriptionItems } = useQuery({
    queryKey: ["prescription-items", selectedPrescriptionId],
    queryFn: async () => {
      if (!selectedPrescriptionId) return [];

      const { data, error } = await supabase
        .from("prescription_items")
        .select(`
          id,
          medication_name,
          medication_id,
          quantity,
          dosage,
          frequency,
          duration
        `)
        .eq("prescription_id", selectedPrescriptionId);

      if (error) {
        console.error("Error fetching prescription items:", error);
        return [];
      }

      return data as PrescriptionItemType[];
    },
    enabled: !!selectedPrescriptionId,
  });

  // Fetch medication prices
  const { data: medications } = useQuery({
    queryKey: ["medications"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("medications")
        .select("id, name, price");

      if (error) {
        console.error("Error fetching medications:", error);
        return [];
      }

      return data;
    },
  });

  useEffect(() => {
    setBillingItems(items);
  }, [items]);

  const handleItemChange = (index: number, field: keyof BillingItem, value: any) => {
    const updatedItems = [...billingItems];
    updatedItems[index][field] = value;

    // Recalculate total price
    if (field === "unit_price" || field === "quantity" || field === "discount") {
      const unitPrice = updatedItems[index].unit_price || 0;
      const quantity = updatedItems[index].quantity || 0;
      const discount = updatedItems[index].discount || 0;
      updatedItems[index].total_price = (unitPrice * quantity) - discount;
    }

    setBillingItems(updatedItems);
    onChange(updatedItems);
    if (onItemsUpdate) {
      onItemsUpdate(updatedItems);
    }
  };

  const addItem = () => {
    const newItem: BillingItem = {
      item_type: "consultation",
      item_description: "Consultation Fee",
      unit_price: 0,
      quantity: 1,
      discount: 0,
      total_price: 0,
    };
    const newItems = [...billingItems, newItem];
    setBillingItems(newItems);
    onChange(newItems);
    if (onItemsUpdate) {
      onItemsUpdate(newItems);
    }
  };

  const removeItem = (index: number) => {
    const updatedItems = billingItems.filter((_, i) => i !== index);
    setBillingItems(updatedItems);
    onChange(updatedItems);
    if (onItemsUpdate) {
      onItemsUpdate(updatedItems);
    }
  };

  const addPrescriptionItems = () => {
    if (!prescriptionItems || prescriptionItems.length === 0) {
      toast({
        title: "No items found",
        description: "The selected prescription has no medication items",
        variant: "destructive",
      });
      return;
    }

    // Create billing items from prescription items
    const newBillingItems = prescriptionItems.map((item: PrescriptionItemType) => {
      // Find medication price
      const medication = medications?.find((med) => med.id === item.medication_id);
      const price = medication?.price || 0;

      return {
        item_type: "medication",
        item_description: `${item.medication_name} (${item.dosage}) - ${item.frequency}`,
        unit_price: price,
        quantity: item.quantity,
        discount: 0,
        total_price: price * item.quantity,
        item_id: item.medication_id,
      };
    });

    // Add new items to existing billing items
    const updatedItems = [...billingItems, ...newBillingItems];
    setBillingItems(updatedItems);
    onChange(updatedItems);
    if (onItemsUpdate) {
      onItemsUpdate(updatedItems);
    }
    setShowPrescriptionDialog(false);
  };

  return (
    <div className="space-y-4">
      {billingItems.map((item, index) => (
        <div key={index} className="grid grid-cols-12 gap-4 items-center">
          <div className="col-span-3">
            <Label htmlFor={`item-type-${index}`}>Type</Label>
            <Select
              value={item.item_type}
              onValueChange={(value) =>
                handleItemChange(index, "item_type", value)
              }
            >
              <SelectTrigger id={`item-type-${index}`}>
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="consultation">Consultation</SelectItem>
                <SelectItem value="procedure">Procedure</SelectItem>
                <SelectItem value="lab_test">Lab Test</SelectItem>
                <SelectItem value="medication">Medication</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="col-span-3">
            <Label htmlFor={`item-description-${index}`}>Description</Label>
            <Input
              id={`item-description-${index}`}
              value={item.item_description}
              onChange={(e) =>
                handleItemChange(index, "item_description", e.target.value)
              }
            />
          </div>

          <div>
            <Label htmlFor={`item-price-${index}`}>Price</Label>
            <Input
              id={`item-price-${index}`}
              type="number"
              value={item.unit_price}
              onChange={(e) =>
                handleItemChange(index, "unit_price", parseFloat(e.target.value) || 0)
              }
            />
          </div>

          <div>
            <Label htmlFor={`item-quantity-${index}`}>Qty</Label>
            <Input
              id={`item-quantity-${index}`}
              type="number"
              min={1}
              value={item.quantity}
              onChange={(e) =>
                handleItemChange(
                  index,
                  "quantity",
                  parseInt(e.target.value) || 1
                )
              }
            />
          </div>

          <div>
            <Label htmlFor={`item-discount-${index}`}>Discount</Label>
            <Input
              id={`item-discount-${index}`}
              type="number"
              min={0}
              value={item.discount}
              onChange={(e) =>
                handleItemChange(
                  index,
                  "discount",
                  parseFloat(e.target.value) || 0
                )
              }
            />
          </div>

          <div>
            <Label htmlFor={`item-total-${index}`}>Total</Label>
            <Input
              id={`item-total-${index}`}
              value={item.total_price.toFixed(2)}
              readOnly
            />
          </div>

          <div className="flex items-end">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => removeItem(index)}
              className="text-destructive"
              type="button"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      ))}

      <div className="flex gap-4">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-2"
          onClick={addItem}
        >
          <PlusCircle className="mr-2 h-4 w-4" />
          Add Item
        </Button>
        
        {patientId && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="mt-2"
            onClick={() => setShowPrescriptionDialog(true)}
          >
            <PlusCircle className="mr-2 h-4 w-4" />
            Add from Prescriptions
          </Button>
        )}
      </div>

      <Dialog open={showPrescriptionDialog} onOpenChange={setShowPrescriptionDialog}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Add from Prescriptions</DialogTitle>
            <DialogDescription>
              Select a prescription to add its medications to this bill
            </DialogDescription>
          </DialogHeader>
          
          {prescriptions && prescriptions.length > 0 ? (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="prescription-select">Select Prescription</Label>
                <Select
                  value={selectedPrescriptionId || ""}
                  onValueChange={(value) => setSelectedPrescriptionId(value)}
                >
                  <SelectTrigger id="prescription-select">
                    <SelectValue placeholder="Select a prescription" />
                  </SelectTrigger>
                  <SelectContent>
                    {prescriptions.map((prescription) => (
                      <SelectItem key={prescription.id} value={prescription.id}>
                        {new Date(prescription.prescription_date).toLocaleDateString()} - Dr. {prescription.doctors?.name}
                        {prescription.diagnosis ? ` (${prescription.diagnosis})` : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              {selectedPrescriptionId && prescriptionItems && prescriptionItems.length > 0 ? (
                <Card>
                  <CardContent className="p-4">
                    <h3 className="font-medium mb-2">Medications in this Prescription</h3>
                    <ul className="list-disc pl-5 space-y-1">
                      {prescriptionItems.map((item) => (
                        <li key={item.id}>
                          {item.medication_name} - {item.quantity} units 
                          ({item.dosage}, {item.frequency})
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              ) : selectedPrescriptionId ? (
                <p className="text-center text-muted-foreground py-2">
                  No medications found in this prescription
                </p>
              ) : null}
            </div>
          ) : (
            <p className="text-center text-muted-foreground py-4">
              No active prescriptions found for this patient
            </p>
          )}
          
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowPrescriptionDialog(false)}
            >
              Cancel
            </Button>
            <Button 
              onClick={addPrescriptionItems}
              disabled={!selectedPrescriptionId || !prescriptionItems || prescriptionItems.length === 0}
            >
              Add to Bill
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
