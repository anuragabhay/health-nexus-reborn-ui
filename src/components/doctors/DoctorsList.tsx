
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Edit2, Trash2, Phone, Mail, RefreshCcw } from "lucide-react";
import { DoctorForm } from "./DoctorForm";
import { 
  AlertDialog,
  AlertDialogAction, 
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface Doctor {
  id: string;
  name: string;
  specialization: string;
  department: string;
  experience: number | null;
  qualification: string | null;
  contact_number: string | null;
  email: string | null;
  available_days: string[] | null;
  consultation_fee: number | null;
}

interface DoctorsListProps {
  filter: "all" | "specialists" | "departments";
}

export function DoctorsList({ filter }: DoctorsListProps) {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [filteredDoctors, setFilteredDoctors] = useState<Doctor[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [specializationFilter, setSpecializationFilter] = useState("");
  const [departments, setDepartments] = useState<string[]>([]);
  const [specializations, setSpecializations] = useState<string[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [currentDoctor, setCurrentDoctor] = useState<Doctor | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [doctorToDelete, setDoctorToDelete] = useState<Doctor | null>(null);

  const { toast } = useToast();

  useEffect(() => {
    fetchDoctors();
  }, []);

  useEffect(() => {
    if (doctors.length > 0) {
      // Extract unique departments and specializations
      const uniqueDepartments = [...new Set(doctors.map(doctor => doctor.department))];
      const uniqueSpecializations = [...new Set(doctors.map(doctor => doctor.specialization))];
      
      setDepartments(uniqueDepartments);
      setSpecializations(uniqueSpecializations);
      
      // Apply filters
      let filtered = [...doctors];
      
      if (searchTerm) {
        filtered = filtered.filter(doc => 
          doc.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
          doc.specialization.toLowerCase().includes(searchTerm.toLowerCase()) ||
          doc.department.toLowerCase().includes(searchTerm.toLowerCase())
        );
      }
      
      if (departmentFilter && departmentFilter !== "all-departments") {
        filtered = filtered.filter(doc => doc.department === departmentFilter);
      }
      
      if (specializationFilter && specializationFilter !== "all-specializations") {
        filtered = filtered.filter(doc => doc.specialization === specializationFilter);
      }
      
      setFilteredDoctors(filtered);
    }
  }, [doctors, searchTerm, departmentFilter, specializationFilter]);

  const fetchDoctors = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('doctors')
        .select('*')
        .order('name');

      if (error) {
        throw error;
      }

      setDoctors(data || []);
      setFilteredDoctors(data || []);
    } catch (error) {
      console.error('Error fetching doctors:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Could not fetch doctors. Please try again later.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (doctor: Doctor) => {
    setCurrentDoctor(doctor);
    setIsEditing(true);
  };

  const handleDelete = async () => {
    if (!doctorToDelete) return;
    
    try {
      const { error } = await supabase
        .from('doctors')
        .delete()
        .eq('id', doctorToDelete.id);

      if (error) {
        throw error;
      }

      setDoctors(doctors.filter(doc => doc.id !== doctorToDelete.id));
      toast({
        title: "Doctor Deleted",
        description: `${doctorToDelete.name} has been removed from the system.`
      });
    } catch (error) {
      console.error('Error deleting doctor:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Could not delete doctor. Please try again later."
      });
    } finally {
      setIsDeleteDialogOpen(false);
      setDoctorToDelete(null);
    }
  };

  const confirmDelete = (doctor: Doctor) => {
    setDoctorToDelete(doctor);
    setIsDeleteDialogOpen(true);
  };

  return (
    <div className="space-y-4">
      {!isEditing ? (
        <>
          <div className="flex flex-col space-y-4 md:flex-row md:space-y-0 md:space-x-4">
            <Input
              placeholder="Search doctors..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="md:w-1/3"
            />
            
            <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
              <SelectTrigger className="md:w-1/3">
                <SelectValue placeholder="Filter by Department" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all-departments">All Departments</SelectItem>
                {departments.map(dept => (
                  <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Select value={specializationFilter} onValueChange={setSpecializationFilter}>
              <SelectTrigger className="md:w-1/3">
                <SelectValue placeholder="Filter by Specialization" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all-specializations">All Specializations</SelectItem>
                {specializations.map(spec => (
                  <SelectItem key={spec} value={spec}>{spec}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button variant="outline" onClick={fetchDoctors} className="md:w-auto">
              <RefreshCcw className="mr-2 h-4 w-4" /> Refresh
            </Button>
          </div>

          {isLoading ? (
            <div className="text-center py-8">
              <RefreshCcw className="animate-spin h-8 w-8 mx-auto text-primary" />
              <p className="mt-2 text-muted-foreground">Loading doctors...</p>
            </div>
          ) : filteredDoctors.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">No doctors found. Add a new doctor or adjust your filters.</p>
            </div>
          ) : (
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Specialization</TableHead>
                    <TableHead>Experience</TableHead>
                    <TableHead>Qualification</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Fee</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredDoctors.map((doctor) => (
                    <TableRow key={doctor.id}>
                      <TableCell className="font-medium">{doctor.name}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{doctor.department}</Badge>
                      </TableCell>
                      <TableCell>{doctor.specialization}</TableCell>
                      <TableCell>{doctor.experience ? `${doctor.experience} years` : "N/A"}</TableCell>
                      <TableCell>{doctor.qualification || "N/A"}</TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          {doctor.contact_number && (
                            <div className="flex items-center text-xs">
                              <Phone className="h-3 w-3 mr-1" /> {doctor.contact_number}
                            </div>
                          )}
                          {doctor.email && (
                            <div className="flex items-center text-xs mt-1">
                              <Mail className="h-3 w-3 mr-1" /> {doctor.email}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {doctor.consultation_fee ? `$${doctor.consultation_fee.toFixed(2)}` : "N/A"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end space-x-2">
                          <Button variant="outline" size="sm" onClick={() => handleEdit(doctor)}>
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => confirmDelete(doctor)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          )}
        </>
      ) : (
        <DoctorForm 
          initialData={currentDoctor} 
          onCancel={() => {
            setIsEditing(false);
            setCurrentDoctor(null);
          }}
          onSuccess={() => {
            setIsEditing(false);
            setCurrentDoctor(null);
            fetchDoctors();
          }}
        />
      )}

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete {doctorToDelete?.name} from the system.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
