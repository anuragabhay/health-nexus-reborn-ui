
import { useState } from "react";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Eye } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const MOCK_APPOINTMENTS = [
  {
    id: "101",
    patient: "Sara Stalin",
    condition: "Fever",
    doctor: "Dr. Ryan Sylla",
    date: "2025-04-05",
    time: "07:20 AM",
    contact: "+44 832 283 2811",
    status: "Accepted",
    notes: "Patient complaining of high fever and body ache since 2 days.",
  },
  {
    id: "102",
    patient: "Winnie John",
    condition: "Allergies",
    doctor: "Dr. James",
    date: "2025-04-05",
    time: "08:14 AM",
    contact: "+44 897 356 8419",
    status: "Waiting",
    notes: "Seasonal allergy symptoms, needs prescription refill.",
  },
  {
    id: "103",
    patient: "Alicia Smith",
    condition: "Mononucleosis",
    doctor: "Dr. Anderson",
    date: "2025-04-05",
    time: "08:35 AM",
    contact: "+44 811 345 6441",
    status: "Waiting",
    notes: "Follow-up appointment for mono treatment.",
  },
  {
    id: "104",
    patient: "David Warner",
    condition: "Headaches",
    doctor: "Dr. Emily Carter",
    date: "2025-04-05",
    time: "08:50 AM",
    contact: "+44 987 332 8911",
    status: "Accepted",
    notes: "Recurring migraines, needs evaluation and new medication.",
  },
  {
    id: "105",
    patient: "Vichy Stan",
    condition: "Conjunctivitis",
    doctor: "Dr. Michael Patel",
    date: "2025-04-05",
    time: "09:10 AM",
    contact: "+44 789 823 0011",
    status: "Waiting",
    notes: "Red eye, tearing, and discharge from left eye since yesterday.",
  },
];

export function AppointmentsList() {
  const [viewAppointment, setViewAppointment] = useState<typeof MOCK_APPOINTMENTS[0] | null>(null);
  
  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="table-header">ID</TableHead>
            <TableHead className="table-header">Patient</TableHead>
            <TableHead className="table-header">Condition</TableHead>
            <TableHead className="table-header">Doctor</TableHead>
            <TableHead className="table-header">Date/Time</TableHead>
            <TableHead className="table-header">Status</TableHead>
            <TableHead className="table-header">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {MOCK_APPOINTMENTS.map((appointment) => (
            <TableRow key={appointment.id} className="table-row">
              <TableCell className="table-cell font-medium">#{appointment.id}</TableCell>
              <TableCell className="table-cell">{appointment.patient}</TableCell>
              <TableCell className="table-cell">{appointment.condition}</TableCell>
              <TableCell className="table-cell">{appointment.doctor}</TableCell>
              <TableCell className="table-cell">{`${appointment.date} | ${appointment.time}`}</TableCell>
              <TableCell className="table-cell">
                <Badge 
                  className={
                    appointment.status === "Accepted" ? "bg-green-500" :
                    appointment.status === "Rejected" ? "bg-red-500" : "bg-purple-500"
                  }
                >
                  {appointment.status}
                </Badge>
              </TableCell>
              <TableCell className="table-cell">
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="h-8 w-8 p-0" 
                  onClick={() => setViewAppointment(appointment)}
                >
                  <Eye className="h-4 w-4" />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      
      <Dialog open={!!viewAppointment} onOpenChange={() => setViewAppointment(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Appointment Details</DialogTitle>
            <DialogDescription>
              View the complete details of this appointment.
            </DialogDescription>
          </DialogHeader>
          
          {viewAppointment && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h4 className="text-sm font-medium">Patient</h4>
                  <p className="text-sm">{viewAppointment.patient}</p>
                </div>
                <div>
                  <h4 className="text-sm font-medium">Doctor</h4>
                  <p className="text-sm">{viewAppointment.doctor}</p>
                </div>
                <div>
                  <h4 className="text-sm font-medium">Date</h4>
                  <p className="text-sm">{viewAppointment.date}</p>
                </div>
                <div>
                  <h4 className="text-sm font-medium">Time</h4>
                  <p className="text-sm">{viewAppointment.time}</p>
                </div>
                <div>
                  <h4 className="text-sm font-medium">Condition</h4>
                  <p className="text-sm">{viewAppointment.condition}</p>
                </div>
                <div>
                  <h4 className="text-sm font-medium">Status</h4>
                  <Badge 
                    className={
                      viewAppointment.status === "Accepted" ? "bg-green-500" :
                      viewAppointment.status === "Rejected" ? "bg-red-500" : "bg-purple-500"
                    }
                  >
                    {viewAppointment.status}
                  </Badge>
                </div>
                <div className="col-span-2">
                  <h4 className="text-sm font-medium">Contact Information</h4>
                  <p className="text-sm">{viewAppointment.contact}</p>
                </div>
                <div className="col-span-2">
                  <h4 className="text-sm font-medium">Notes</h4>
                  <p className="text-sm">{viewAppointment.notes}</p>
                </div>
              </div>
            </div>
          )}
          
          <DialogFooter>
            <Button onClick={() => setViewAppointment(null)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
