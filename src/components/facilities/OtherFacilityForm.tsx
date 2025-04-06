
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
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
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

const facilityTypes = [
  "Operating Room",
  "ICU Room",
  "Conference Room",
  "Laboratory",
  "Radiology Room",
  "Therapy Room",
  "Emergency Room",
  "Cafeteria",
  "Waiting Area",
  "Pharmacy",
  "Other"
];

const facilityStatuses = [
  "Available",
  "Occupied",
  "Maintenance",
  "Reserved"
];

const facilityFormSchema = z.object({
  name: z.string().min(1, "Facility name is required"),
  type: z.string().min(1, "Facility type is required"),
  location: z.string().optional(),
  capacity: z.coerce.number().int().min(0).optional(),
  status: z.string().min(1, "Status is required"),
  description: z.string().optional(),
});

type FacilityFormValues = z.infer<typeof facilityFormSchema>;

interface OtherFacilityFormProps {
  facility: {
    id: string;
    name: string;
    type: string;
    location: string | null;
    capacity: number | null;
    status: string;
    description: string | null;
  } | null;
  onCancel: () => void;
  onSuccess: () => void;
}

export function OtherFacilityForm({ facility, onCancel, onSuccess }: OtherFacilityFormProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<FacilityFormValues>({
    resolver: zodResolver(facilityFormSchema),
    defaultValues: {
      name: facility?.name || "",
      type: facility?.type || "",
      location: facility?.location || "",
      capacity: facility?.capacity || undefined,
      status: facility?.status || "Available",
      description: facility?.description || "",
    },
  });

  const onSubmit = async (data: FacilityFormValues) => {
    setIsSubmitting(true);
    try {
      if (facility) {
        // Update existing facility
        const { error } = await supabase
          .from('other_facilities')
          .update(data)
          .eq('id', facility.id);
        
        if (error) throw error;
        
        toast({
          title: "Facility Updated",
          description: `${data.name} has been updated successfully.`,
        });
      } else {
        // Create new facility
        const { error } = await supabase
          .from('other_facilities')
          .insert([data]);
        
        if (error) throw error;
        
        toast({
          title: "Facility Created",
          description: `${data.name} has been added successfully.`,
        });
      }
      
      onSuccess();
    } catch (error) {
      console.error("Error saving facility:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to save facility. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Facility Name</FormLabel>
                <FormControl>
                  <Input placeholder="e.g., Main Operating Room" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="type"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Facility Type</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select facility type" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {facilityTypes.map(type => (
                      <SelectItem key={type} value={type}>{type}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <FormField
            control={form.control}
            name="location"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Location</FormLabel>
                <FormControl>
                  <Input placeholder="e.g., Building A, Floor 3" {...field} value={field.value || ""} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="capacity"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Capacity</FormLabel>
                <FormControl>
                  <Input type="number" placeholder="e.g., 20" {...field} value={field.value === undefined ? "" : field.value} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="status"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Status</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {facilityStatuses.map(status => (
                      <SelectItem key={status} value={status}>{status}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea 
                  placeholder="Additional details about this facility..." 
                  className="min-h-[100px]"
                  {...field}
                  value={field.value || ""}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex justify-end space-x-4 pt-4">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Saving..." : facility ? "Update Facility" : "Add Facility"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
