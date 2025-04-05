
import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";

type Patient = {
  id: string;
  first_name?: string;
  last_name?: string;
  name?: string;
  gender?: string;
  phone?: string;
  email?: string;
  created_at: string;
};

const fetchRecentPatients = async () => {
  const { data, error } = await supabase
    .from('patients')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(5);
  
  if (error) throw error;
  return data;
};

export function RecentPatients() {
  const { data: patients, isLoading, error } = useQuery({
    queryKey: ['recentPatients'],
    queryFn: fetchRecentPatients,
    refetchInterval: 60000, // Refetch every minute
  });

  const [realTimePatients, setRealTimePatients] = useState<Patient[]>([]);
  
  useEffect(() => {
    if (patients) {
      setRealTimePatients(patients);
    }
  }, [patients]);
  
  // Setup realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel('patients-changes')
      .on('postgres_changes', 
        { 
          event: '*', 
          schema: 'public', 
          table: 'patients' 
        }, 
        async () => {
          // Refetch the data on any change
          const { data: refreshedPatients } = await supabase
            .from('patients')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(5);
            
          if (refreshedPatients) {
            setRealTimePatients(refreshedPatients);
          }
        }
      )
      .subscribe();
      
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);
  
  const getPatientName = (patient: Patient) => {
    if (patient.name) return patient.name;
    if (patient.first_name && patient.last_name) {
      return `${patient.first_name} ${patient.last_name}`;
    }
    return "Unknown Patient";
  };
  
  if (isLoading) {
    return (
      <Card className="p-4">
        <p className="text-center text-muted-foreground">Loading patient data...</p>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="p-4">
        <p className="text-center text-red-500">Failed to load patient data</p>
      </Card>
    );
  }

  if (!realTimePatients || realTimePatients.length === 0) {
    return (
      <Card className="p-4">
        <p className="text-center text-muted-foreground">No patients found</p>
      </Card>
    );
  }

  return (
    <Card>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Gender</TableHead>
            <TableHead>Contact</TableHead>
            <TableHead>Registered On</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {realTimePatients.map((patient) => (
            <TableRow key={patient.id}>
              <TableCell className="font-medium">
                {getPatientName(patient)}
              </TableCell>
              <TableCell>
                {patient.gender ? (
                  <Badge 
                    variant="outline" 
                    className={patient.gender.toLowerCase() === 'female' 
                      ? 'bg-pink-500/10 text-pink-500'
                      : patient.gender.toLowerCase() === 'male'
                        ? 'bg-blue-500/10 text-blue-500' 
                        : 'bg-purple-500/10 text-purple-500'}
                  >
                    {patient.gender}
                  </Badge>
                ) : (
                  '—'
                )}
              </TableCell>
              <TableCell>
                {patient.phone || patient.email || '—'}
              </TableCell>
              <TableCell>
                {patient.created_at 
                  ? format(new Date(patient.created_at), 'dd/MM/yyyy') 
                  : '—'}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}
