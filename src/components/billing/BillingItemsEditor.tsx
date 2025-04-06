
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableFooter,
} from "@/components/ui/table";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Plus, X, Edit2, Save, Check } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface BillingItem {
  id: string;
  item_description: string;
  item_type: string;
  quantity: number;
  unit_price: number;
  discount: number;
  total_price: number;
}

interface BillingItemsEditorProps {
  items: BillingItem[];
  onItemsUpdate: (items: BillingItem[]) => void;
  readOnly?: boolean;
}

export function BillingItemsEditor({ items, onItemsUpdate, readOnly = false }: BillingItemsEditorProps) {
  const [billingItems, setBillingItems] = useState<BillingItem[]>([]);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [newItemDescription, setNewItemDescription] = useState("");
  const [newItemType, setNewItemType] = useState("consultation");
  const [newItemQuantity, setNewItemQuantity] = useState(1);
  const [newItemUnitPrice, setNewItemUnitPrice] = useState(0);
  const [newItemDiscount, setNewItemDiscount] = useState(0);

  const { toast } = useToast();

  useEffect(() => {
    setBillingItems(items);
  }, [items]);

  const handleAddItem = () => {
    if (!newItemDescription || !newItemType) {
      toast({
        variant: "destructive",
        title: "Missing Information",
        description: "Please provide all required item details."
      });
      return;
    }

    const totalPrice = (newItemUnitPrice * newItemQuantity) - newItemDiscount;
    
    const newItem: BillingItem = {
      id: `temp-${Date.now().toString()}`,
      item_description: newItemDescription,
      item_type: newItemType,
      quantity: newItemQuantity,
      unit_price: newItemUnitPrice,
      discount: newItemDiscount,
      total_price: totalPrice > 0 ? totalPrice : 0
    };

    const updatedItems = [...billingItems, newItem];
    setBillingItems(updatedItems);
    onItemsUpdate(updatedItems);

    // Reset form
    setNewItemDescription("");
    setNewItemType("consultation");
    setNewItemQuantity(1);
    setNewItemUnitPrice(0);
    setNewItemDiscount(0);
  };

  const handleRemoveItem = (id: string) => {
    const updatedItems = billingItems.filter(item => item.id !== id);
    setBillingItems(updatedItems);
    onItemsUpdate(updatedItems);
  };

  const handleEditItem = (id: string) => {
    setEditingItemId(id);
  };

  const handleSaveEdit = (id: string, field: string, value: string | number) => {
    const updatedItems = billingItems.map(item => {
      if (item.id === id) {
        const updatedItem = { ...item, [field]: value };
        
        // Recalculate total price if quantity, unit price, or discount has changed
        if (field === 'quantity' || field === 'unit_price' || field === 'discount') {
          const quantity = field === 'quantity' ? Number(value) : item.quantity;
          const unitPrice = field === 'unit_price' ? Number(value) : item.unit_price;
          const discount = field === 'discount' ? Number(value) : item.discount;
          
          updatedItem.total_price = (unitPrice * quantity) - discount;
          if (updatedItem.total_price < 0) updatedItem.total_price = 0;
        }
        
        return updatedItem;
      }
      return item;
    });
    
    setBillingItems(updatedItems);
    onItemsUpdate(updatedItems);
  };

  const handleFinishEdit = () => {
    setEditingItemId(null);
  };

  const calculateTotal = () => {
    return billingItems.reduce((sum, item) => sum + item.total_price, 0);
  };

  const itemTypes = [
    "consultation",
    "procedure",
    "medication",
    "lab_test",
    "imaging",
    "room_charge",
    "service",
    "equipment",
    "other"
  ];

  return (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle>Invoice Items</CardTitle>
        <CardDescription>Add, edit or remove items from this invoice</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Description</TableHead>
              <TableHead>Type</TableHead>
              <TableHead className="text-center">Quantity</TableHead>
              <TableHead className="text-right">Unit Price</TableHead>
              <TableHead className="text-right">Discount</TableHead>
              <TableHead className="text-right">Total</TableHead>
              {!readOnly && <TableHead className="text-right">Actions</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {billingItems.map((item) => (
              <TableRow key={item.id}>
                <TableCell>
                  {editingItemId === item.id ? (
                    <Input 
                      value={item.item_description} 
                      onChange={(e) => handleSaveEdit(item.id, 'item_description', e.target.value)}
                    />
                  ) : (
                    item.item_description
                  )}
                </TableCell>
                <TableCell>
                  {editingItemId === item.id ? (
                    <Select 
                      value={item.item_type} 
                      onValueChange={(value) => handleSaveEdit(item.id, 'item_type', value)}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        {itemTypes.map((type) => (
                          <SelectItem key={type} value={type}>
                            {type.charAt(0).toUpperCase() + type.slice(1).replace('_', ' ')}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    item.item_type.charAt(0).toUpperCase() + item.item_type.slice(1).replace('_', ' ')
                  )}
                </TableCell>
                <TableCell className="text-center">
                  {editingItemId === item.id ? (
                    <Input 
                      type="number"
                      min="1"
                      value={item.quantity} 
                      onChange={(e) => handleSaveEdit(item.id, 'quantity', parseInt(e.target.value) || 1)}
                      className="w-16 mx-auto text-center"
                    />
                  ) : (
                    item.quantity
                  )}
                </TableCell>
                <TableCell className="text-right">
                  {editingItemId === item.id ? (
                    <Input 
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.unit_price} 
                      onChange={(e) => handleSaveEdit(item.id, 'unit_price', parseFloat(e.target.value) || 0)}
                      className="w-24 ml-auto text-right"
                    />
                  ) : (
                    `$${item.unit_price.toFixed(2)}`
                  )}
                </TableCell>
                <TableCell className="text-right">
                  {editingItemId === item.id ? (
                    <Input 
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.discount} 
                      onChange={(e) => handleSaveEdit(item.id, 'discount', parseFloat(e.target.value) || 0)}
                      className="w-24 ml-auto text-right"
                    />
                  ) : (
                    `$${item.discount.toFixed(2)}`
                  )}
                </TableCell>
                <TableCell className="text-right font-medium">
                  ${item.total_price.toFixed(2)}
                </TableCell>
                {!readOnly && (
                  <TableCell className="text-right">
                    <div className="flex justify-end space-x-2">
                      {editingItemId === item.id ? (
                        <Button variant="ghost" size="sm" onClick={handleFinishEdit}>
                          <Check className="h-4 w-4 text-green-500" />
                        </Button>
                      ) : (
                        <Button variant="ghost" size="sm" onClick={() => handleEditItem(item.id)}>
                          <Edit2 className="h-4 w-4" />
                        </Button>
                      )}
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => handleRemoveItem(item.id)}
                        className="text-destructive"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                )}
              </TableRow>
            ))}
            
            {!readOnly && (
              <TableRow>
                <TableCell>
                  <Input 
                    placeholder="Item description" 
                    value={newItemDescription} 
                    onChange={(e) => setNewItemDescription(e.target.value)}
                  />
                </TableCell>
                <TableCell>
                  <Select value={newItemType} onValueChange={setNewItemType}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      {itemTypes.map((type) => (
                        <SelectItem key={type} value={type}>
                          {type.charAt(0).toUpperCase() + type.slice(1).replace('_', ' ')}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell className="text-center">
                  <Input 
                    type="number"
                    min="1"
                    value={newItemQuantity} 
                    onChange={(e) => setNewItemQuantity(parseInt(e.target.value) || 1)}
                    className="w-16 mx-auto text-center"
                  />
                </TableCell>
                <TableCell className="text-right">
                  <Input 
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={newItemUnitPrice || ""} 
                    onChange={(e) => setNewItemUnitPrice(parseFloat(e.target.value) || 0)}
                    className="w-24 ml-auto text-right"
                  />
                </TableCell>
                <TableCell className="text-right">
                  <Input 
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={newItemDiscount || ""} 
                    onChange={(e) => setNewItemDiscount(parseFloat(e.target.value) || 0)}
                    className="w-24 ml-auto text-right"
                  />
                </TableCell>
                <TableCell className="text-right font-medium">
                  ${Math.max(0, (newItemUnitPrice * newItemQuantity) - newItemDiscount).toFixed(2)}
                </TableCell>
                <TableCell className="text-right">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={handleAddItem}
                    className="w-full"
                  >
                    <Plus className="h-4 w-4 mr-2" /> Add
                  </Button>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell colSpan={readOnly ? 5 : 6} className="text-right font-semibold">
                Total:
              </TableCell>
              <TableCell className="text-right font-bold">
                ${calculateTotal().toFixed(2)}
              </TableCell>
              {!readOnly && <TableCell />}
            </TableRow>
          </TableFooter>
        </Table>
      </CardContent>
    </Card>
  );
}
