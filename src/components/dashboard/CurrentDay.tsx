
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

export function CurrentDay() {
  const date = new Date();
  const formattedDate = new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
  
  // Mock data for upcoming appointments
  const upcomingAppointments = [
    {
      id: "A-101",
      time: "10:30 AM",
      patient: "Rahul Sharma",
      type: "Consultation",
      department: "Cardiology",
      isOnline: true,
    },
    {
      id: "A-102",
      time: "11:45 AM",
      patient: "Priya Patel",
      type: "Follow-up",
      department: "Orthopedics",
      isOnline: false,
    },
    {
      id: "A-103",
      time: "2:15 PM",
      patient: "Arjun Singh",
      type: "Surgery Prep",
      department: "General Surgery",
      isOnline: false,
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-medium">Today</CardTitle>
        <CardDescription>{formattedDate}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <h4 className="text-sm font-medium">Upcoming Appointments</h4>
          <div className="space-y-2">
            {upcomingAppointments.map((appointment) => (
              <div key={appointment.id} className="flex items-center space-x-4 p-2 rounded-lg border">
                <Avatar>
                  <AvatarFallback className="bg-primary/10 text-primary">
                    {appointment.patient.charAt(0)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <p className="text-sm font-medium">{appointment.patient}</p>
                  <div className="flex items-center space-x-2 text-xs text-muted-foreground">
                    <span>{appointment.time}</span>
                    <span>•</span>
                    <span>{appointment.type}</span>
                    <span>•</span>
                    <span>{appointment.department}</span>
                  </div>
                </div>
                <div 
                  className={`px-2 py-1 rounded-full text-xs ${
                    appointment.isOnline 
                      ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300" 
                      : "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300"
                  }`}
                >
                  {appointment.isOnline ? "Online" : "In-person"}
                </div>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
      <CardFooter className="border-t pt-4 flex justify-center">
        <a href="/appointments" className="text-sm text-primary hover:underline">
          View all appointments
        </a>
      </CardFooter>
    </Card>
  );
}
