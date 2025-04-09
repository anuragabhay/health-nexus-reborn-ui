
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const facilitySchema = z.object({
  name: z.string().min(1, 'Name is required'),
  type: z.string().min(1, 'Type is required'),
  location: z.string().optional(),
  capacity: z.coerce.number().int().optional(),
  status: z.string().default('available'),
  description: z.string().optional(),
});

type FacilityFormValues = z.infer<typeof facilitySchema>;

interface OtherFacilityFormProps {
  facility?: {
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
    resolver: zodResolver(facilitySchema),
    defaultValues: {
      name: facility?.name || '',
      type: facility?.type || '',
      location: facility?.location || '',
      capacity: facility?.capacity || undefined,
      status: facility?.status || 'available',
      description: facility?.description || '',
    },
  });

  const onSubmit = async (data: FacilityFormValues) => {
    setIsSubmitting(true);
    try {
      if (facility?.id) {
        const { error } = await supabase
          .from('other_facilities')
          .update({
            name: data.name,
            type: data.type,
            location: data.location || null,
            capacity: data.capacity || null,
            status: data.status,
            description: data.description || null,
          })
          .eq('id', facility.id);

        if (error) throw error;
        toast({
          title: "Facility Updated",
          description: "The facility has been updated successfully.",
        });
      } else {
        const { error } = await supabase
          .from('other_facilities')
          .insert([{
            name: data.name,
            type: data.type,
            location: data.location || null,
            capacity: data.capacity || null,
            status: data.status,
            description: data.description || null,
          }]);

        if (error) throw error;
        toast({
          title: "Facility Added",
          description: "The new facility has been added successfully.",
        });
      }
      onSuccess();
    } catch (error: any) {
      console.error('Error saving facility:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to save facility. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const facilityTypes = [
    "Operating Room",
    "Laboratory",
    "Imaging",
    "Cafeteria",
    "Recreation Area",
    "Conference Room",
    "Administration Office",
    "Nurses Station",
    "Pharmacy Area",
    "Physical Therapy",
    "Emergency Room",
    "Waiting Room",
    "Storage",
    "ICU",
    "Other"
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>{facility ? 'Edit Facility' : 'Add New Facility'}</CardTitle>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Facility name" {...field} />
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
                    <FormLabel>Type</FormLabel>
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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="location"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Location</FormLabel>
                    <FormControl>
                      <Input placeholder="Building/Floor/Room" {...field} value={field.value || ''} />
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
                      <Input 
                        type="number" 
                        placeholder="Number of people" 
                        {...field}
                        value={field.value || ''} 
                        onChange={event => field.onChange(event.target.value === '' ? undefined : parseInt(event.target.value, 10))}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Status</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="available">Available</SelectItem>
                      <SelectItem value="in-use">In Use</SelectItem>
                      <SelectItem value="maintenance">Maintenance</SelectItem>
                      <SelectItem value="reserved">Reserved</SelectItem>
                    </SelectContent>
                  </Select>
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
                      placeholder="Additional details about this facility" 
                      className="min-h-[100px]"
                      {...field}
                      value={field.value || ''}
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
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Saving...' : facility ? 'Update Facility' : 'Add Facility'}
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
