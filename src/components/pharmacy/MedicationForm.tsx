import React from 'react';
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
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
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/components/ui/use-toast";

const medicationSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  description: z.string().nullable(),
  dosage: z.string().nullable(),
  price: z.number().nullable(),
});

type MedicationFormData = z.infer<typeof medicationSchema>;

interface Medication {
  id: string;
  name: string;
  description: string | null;
  dosage: string | null;
  price: number | null;
}

interface MedicationFormProps {
  medication?: Medication | null;
  onCancel: () => void;
  onSuccess: () => void;
}

export function MedicationForm({ medication, onCancel, onSuccess }: MedicationFormProps) {
  const [isLoading, setIsLoading] = React.useState(false);
  const { toast } = useToast();

  const form = useForm<MedicationFormData>({
    resolver: zodResolver(medicationSchema),
    defaultValues: {
      name: medication?.name || "",
      description: medication?.description || "",
      dosage: medication?.dosage || "",
      price: medication?.price || null,
    },
  });

  const onSubmit = async (data: MedicationFormData) => {
    setIsLoading(true);
    try {
      if (medication?.id) {
        // Update existing medication
        const { error } = await supabase
          .from('medications')
          .update({
            name: data.name,
            description: data.description,
            dosage: data.dosage,
            price: data.price
          })
          .eq('id', medication.id);

        if (error) throw error;
        toast({
          title: "Success",
          description: "Medication updated successfully"
        });
      } else {
        // Insert new medication
        const { error } = await supabase
          .from('medications')
          .insert([{
            name: data.name,
            description: data.description,
            dosage: data.dosage,
            price: data.price
          }]);

        if (error) throw error;
        toast({
          title: "Success",
          description: "Medication added successfully"
        });
      }

      onSuccess();
    } catch (error: any) {
      console.error('Error saving medication:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to save medication"
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{medication ? 'Edit Medication' : 'Add New Medication'}</CardTitle>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter medication name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Enter medication description"
                      {...field}
                      value={field.value || ''}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="dosage"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Dosage</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="Enter dosage information"
                      {...field}
                      value={field.value || ''}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="price"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Price</FormLabel>
                  <FormControl>
                    <Input 
                      type="number"
                      placeholder="Enter price"
                      {...field}
                      value={field.value || ''}
                      onChange={e => field.onChange(e.target.value ? Number(e.target.value) : null)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end space-x-2">
              <Button type="button" variant="outline" onClick={onCancel}>
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? "Saving..." : medication ? "Update" : "Add"}
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
