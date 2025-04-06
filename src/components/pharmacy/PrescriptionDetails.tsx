
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { format } from "date-fns";
import { ChevronLeft, Printer, Edit, FileText, Calendar } from "lucide-react";

interface PrescriptionDetailsProps {
  prescriptionId: string;
  onBack: () => void;
  onUpdate: () => void;
}

export function PrescriptionDetails({ prescriptionId, onBack, onUpdate }: PrescriptionDetailsProps) {
  const [prescription, setPrescription] = useState<any | null>(null);
  const [prescriptionItems, setPrescriptionItems] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchPrescriptionDetails();
  }, [prescriptionId]);

  const fetchPrescriptionDetails = async () => {
    setIsLoading(true);
    try {
      // Fetch prescription with joined patient and doctor data
      const { data: prescriptionData, error: prescriptionError } = await supabase
        .from('prescriptions')
        .select(`
          *,
          patients:patient_id (first_name, last_name),
          doctors:doctor_id (name)
        `)
        .eq('id', prescriptionId)
        .single();
      
      if (prescriptionError) throw prescriptionError;

      // Process the data to include patient and doctor names
      const processedPrescription = {
        ...prescriptionData,
        patient_name: prescriptionData.patients ? 
          `${prescriptionData.patients.first_name} ${prescriptionData.patients.last_name}` : 
          'Unknown Patient',
        doctor_name: prescriptionData.doctors ? 
          prescriptionData.doctors.name : 
          'Unknown Doctor'
      };

      setPrescription(processedPrescription);

      // Fetch prescription items
      const { data: itemsData, error: itemsError } = await supabase
        .from('prescription_items')
        .select('*')
        .eq('prescription_id', prescriptionId);
      
      if (itemsError) throw itemsError;
      setPrescriptionItems(itemsData || []);

    } catch (error) {
      console.error("Error fetching prescription details:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load prescription details. Please try again."
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case "active": return "secondary";
      case "completed": return "success";
      case "cancelled": return "destructive";
      default: return "outline";
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex justify-center items-center py-10">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </CardContent>
      </Card>
    );
  }

  if (!prescription) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center py-10">
          <FileText className="h-12 w-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground">Prescription not found</p>
          <Button onClick={onBack} className="mt-4">
            Go Back
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={onBack} className="flex items-center p-2">
          <ChevronLeft className="h-4 w-4 mr-2" /> Back to Prescriptions
        </Button>
        <div className="space-x-2">
          <Button variant="outline" onClick={handlePrint}>
            <Printer className="h-4 w-4 mr-2" /> Print
          </Button>
        </div>
      </div>

      <Card id="prescription-details">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-2xl">Prescription</CardTitle>
          <Badge variant={getStatusBadgeVariant(prescription.status || "active")}>
            {prescription.status || "active"}
          </Badge>
        </CardHeader>

        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <h3 className="font-medium text-sm text-muted-foreground">Patient Information</h3>
              <p className="text-lg font-semibold">{prescription.patient_name}</p>
            </div>

            <div className="space-y-2">
              <h3 className="font-medium text-sm text-muted-foreground">Prescribed By</h3>
              <p className="text-lg font-semibold">{prescription.doctor_name}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <h3 className="font-medium text-sm text-muted-foreground">Prescription Date</h3>
              <div className="flex items-center">
                <Calendar className="h-4 w-4 mr-2 text-muted-foreground" />
                <p>{format(new Date(prescription.prescription_date), "MMMM d, yyyy")}</p>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="font-medium text-sm text-muted-foreground">Diagnosis</h3>
              <p>{prescription.diagnosis || "Not specified"}</p>
            </div>
          </div>

          <div className="pt-4">
            <h3 className="font-medium mb-4">Medications</h3>
            {prescriptionItems.length > 0 ? (
              <div className="border rounded-md overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-1/4">Medication</TableHead>
                      <TableHead>Dosage</TableHead>
                      <TableHead>Frequency</TableHead>
                      <TableHead>Duration</TableHead>
                      <TableHead className="text-center">Quantity</TableHead>
                      <TableHead>Instructions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {prescriptionItems.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell className="font-medium">{item.medication_name}</TableCell>
                        <TableCell>{item.dosage}</TableCell>
                        <TableCell>{item.frequency}</TableCell>
                        <TableCell>{item.duration || "As needed"}</TableCell>
                        <TableCell className="text-center">{item.quantity}</TableCell>
                        <TableCell>{item.instructions || "No specific instructions"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <p className="text-muted-foreground text-center py-4">
                No medications found for this prescription.
              </p>
            )}
          </div>

          {prescription.notes && (
            <div className="pt-4">
              <h3 className="font-medium mb-2">Additional Notes</h3>
              <div className="bg-muted p-4 rounded-md">
                <p>{prescription.notes}</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
