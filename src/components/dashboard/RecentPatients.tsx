
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Edit, Trash } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const MOCK_PATIENTS = [
  {
    id: "P-12345",
    name: "William Zekas",
    age: 34,
    country: "Singapore",
    gender: "Male",
  },
  {
    id: "P-12347",
    name: "Thomas Shelby",
    age: 31,
    country: "USA",
    gender: "Male",
  },
  {
    id: "P-12348",
    name: "Bobby Singer",
    age: 54,
    country: "India",
    gender: "Male",
  },
  {
    id: "P-12349",
    name: "Jane Foster",
    age: 28,
    country: "UK",
    gender: "Female",
  },
  {
    id: "P-12350",
    name: "Priya Sharma",
    age: 42,
    country: "India",
    gender: "Female",
  },
];

export function RecentPatients() {
  function getInitials(name: string) {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("");
  }
  
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-medium">Latest Patients</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="table-header">ID</TableHead>
              <TableHead className="table-header">Name</TableHead>
              <TableHead className="table-header">Age</TableHead>
              <TableHead className="table-header">Country</TableHead>
              <TableHead className="table-header">Gender</TableHead>
              <TableHead className="table-header">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {MOCK_PATIENTS.map((patient) => (
              <TableRow key={patient.id} className="table-row">
                <TableCell className="table-cell">{patient.id}</TableCell>
                <TableCell className="table-cell">
                  <div className="flex items-center gap-2">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="text-xs">
                        {getInitials(patient.name)}
                      </AvatarFallback>
                    </Avatar>
                    <span>{patient.name}</span>
                  </div>
                </TableCell>
                <TableCell className="table-cell">{patient.age}</TableCell>
                <TableCell className="table-cell">{patient.country}</TableCell>
                <TableCell className="table-cell">{patient.gender}</TableCell>
                <TableCell className="table-cell">
                  <div className="flex gap-2">
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                      <Trash className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
