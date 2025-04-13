
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus, Trash2 } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface BillingItem {
  id?: string;
  item_id: string;
  item_description: string;
  unit_price: number;
  quantity: number;
  discount: number;
  total_price: number;
  item_type: string;
  billing_id?: string;
}

interface BillingItemsEditorProps {
  items: BillingItem[];
  onItemsUpdate: (items: BillingItem[]) => void;
  availableItems?: BillingItem[];
  showItemSelector?: boolean;
}

export function BillingItemsEditor({ 
  items, 
  onItemsUpdate,
  availableItems = [],
  showItemSelector = false
}: BillingItemsEditorProps) {
  const [newItem, setNewItem] = useState<BillingItem>({
    item_id: "",
    item_description: "",
    unit_price: 0,
    quantity: 1,
    discount: 0,
    total_price: 0,
    item_type: "service"
  });
  
  const calculateTotal = (price: number, quantity: number, discount: number) => {
    return (price * quantity) - discount;
  };
  
  const handleAddItem = () => {
    // Only add if we have a description and price
    if (newItem.item_description && newItem.unit_price > 0) {
      const totalPrice = calculateTotal(newItem.unit_price, newItem.quantity, newItem.discount);
      
      const itemToAdd = {
        ...newItem,
        total_price: totalPrice,
        id: `temp-${Date.now()}`
      };
      
      onItemsUpdate([...items, itemToAdd]);
      
      // Reset form
      setNewItem({
        item_id: "",
        item_description: "",
        unit_price: 0,
        quantity: 1,
        discount: 0,
        total_price: 0,
        item_type: "service"
      });
    }
  };
  
  const handleRemoveItem = (index: number) => {
    const updatedItems = [...items];
    updatedItems.splice(index, 1);
    onItemsUpdate(updatedItems);
  };
  
  const handleItemChange = (index: number, field: keyof BillingItem, value: any) => {
    const updatedItems = [...items];
    const item = { ...updatedItems[index] };
    
    // @ts-ignore - We know the field exists
    item[field] = value;
    
    // If we're changing a field that affects the total, recalculate it
    if (field === 'unit_price' || field === 'quantity' || field === 'discount') {
      item.total_price = calculateTotal(
        field === 'unit_price' ? value : item.unit_price,
        field === 'quantity' ? value : item.quantity,
        field === 'discount' ? value : item.discount
      );
    }
    
    updatedItems[index] = item;
    onItemsUpdate(updatedItems);
  };

  const handleSelectExistingItem = (selectedItemId: string) => {
    const selectedItem = availableItems.find(item => item.id === selectedItemId);
    if (selectedItem) {
      setNewItem({
        item_id: selectedItem.id || "",
        item_description: selectedItem.item_description,
        unit_price: selectedItem.unit_price,
        quantity: 1,
        discount: 0,
        total_price: selectedItem.unit_price,
        item_type: selectedItem.item_type
      });
    }
  };
  
  const totalAmount = items.reduce((sum, item) => sum + item.total_price, 0);
  
  return (
    <div className="space-y-4">
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[300px]">Description</TableHead>
              <TableHead className="text-right">Unit Price</TableHead>
              <TableHead className="text-right">Quantity</TableHead>
              <TableHead className="text-right">Discount</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead className="w-[50px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length > 0 ? (
              items.map((item, index) => (
                <TableRow key={item.id || index}>
                  <TableCell>
                    <Input
                      value={item.item_description}
                      onChange={(e) => handleItemChange(index, 'item_description', e.target.value)}
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.unit_price}
                      onChange={(e) => handleItemChange(index, 'unit_price', parseFloat(e.target.value) || 0)}
                      className="text-right"
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <Input
                      type="number"
                      min="1"
                      value={item.quantity}
                      onChange={(e) => handleItemChange(index, 'quantity', parseInt(e.target.value) || 1)}
                      className="text-right"
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.discount}
                      onChange={(e) => handleItemChange(index, 'discount', parseFloat(e.target.value) || 0)}
                      className="text-right"
                    />
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    ₹{item.total_price.toFixed(2)}
                  </TableCell>
                  <TableCell>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRemoveItem(index)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground py-4">
                  No items added yet
                </TableCell>
              </TableRow>
            )}
            <TableRow>
              <TableCell colSpan={4} className="text-right font-medium">
                Total Amount:
              </TableCell>
              <TableCell className="text-right font-medium">
                ₹{totalAmount.toFixed(2)}
              </TableCell>
              <TableCell></TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>

      <div className="space-y-4">
        <h3 className="text-lg font-medium">Add Item</h3>
        
        {showItemSelector && availableItems.length > 0 && (
          <div className="mb-4">
            <Select onValueChange={handleSelectExistingItem}>
              <SelectTrigger>
                <SelectValue placeholder="Select an existing item" />
              </SelectTrigger>
              <SelectContent>
                {availableItems.map((item) => (
                  <SelectItem key={item.id} value={item.id || ""}>
                    {item.item_description} (₹{item.unit_price.toFixed(2)})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        
        <div className="grid grid-cols-5 gap-4">
          <div className="col-span-2">
            <Input
              placeholder="Item description"
              value={newItem.item_description}
              onChange={(e) => setNewItem({ ...newItem, item_description: e.target.value })}
            />
          </div>
          <div>
            <Input
              type="number"
              placeholder="Unit price"
              min="0"
              step="0.01"
              value={newItem.unit_price || ''}
              onChange={(e) => setNewItem({ ...newItem, unit_price: parseFloat(e.target.value) || 0 })}
            />
          </div>
          <div>
            <Input
              type="number"
              placeholder="Quantity"
              min="1"
              value={newItem.quantity || ''}
              onChange={(e) => setNewItem({ ...newItem, quantity: parseInt(e.target.value) || 1 })}
            />
          </div>
          <div>
            <Button type="button" onClick={handleAddItem} className="w-full">
              <Plus className="h-4 w-4 mr-2" /> Add
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
