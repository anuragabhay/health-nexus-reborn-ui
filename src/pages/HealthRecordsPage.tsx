
import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Plus, Search, FileText, Trash, Edit, Download } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const MOCK_HEALTH_RECORDS = [
  {
    id: "HR-1001",
    patientName: "Rahul Sharma",
    date: "2025-04-01",
    bloodPressure: { systolic: 120, diastolic: 80 },
    heartRate: 72,
    bloodSugar: 95,
    weight: 75,
    height: 175,
    bmi: 24.5,
    notes: "Regular checkup. Patient in good health.",
  },
  {
    id: "HR-1002",
    patientName: "Priya Patel",
    date: "2025-04-02",
    bloodPressure: { systolic: 110, diastolic: 70 },
    heartRate: 68,
    bloodSugar: 90,
    weight: 62,
    height: 160,
    bmi: 24.2,
    notes: "Patient reports occasional headaches. Prescribed paracetamol as needed.",
  },
  {
    id: "HR-1003",
    patientName: "Amit Kumar",
    date: "2025-04-03",
    bloodPressure: { systolic: 140, diastolic: 90 },
    heartRate: 80,
    bloodSugar: 110,
    weight: 82,
    height: 172,
    bmi: 27.7,
    notes: "High blood pressure. Recommended dietary changes and follow-up in 2 weeks.",
  },
  {
    id: "HR-1004",
    patientName: "Sunita Verma",
    date: "2025-04-03",
    bloodPressure: { systolic: 118, diastolic: 75 },
    heartRate: 70,
    bloodSugar: 92,
    weight: 65,
    height: 158,
    bmi: 26.0,
    notes: "Regular checkup. Everything normal.",
  },
  {
    id: "HR-1005",
    patientName: "Vikram Singh",
    date: "2025-04-04",
    bloodPressure: { systolic: 130, diastolic: 85 },
    heartRate: 74,
    bloodSugar: 100,
    weight: 78,
    height: 180,
    bmi: 24.1,
    notes: "Patient reports improved energy levels after medication adjustment.",
  },
];

export default function HealthRecordsPage() {
  const [selectedRecord, setSelectedRecord] = useState<typeof MOCK_HEALTH_RECORDS[0] | null>(null);

  return (
    <AppLayout>
      <PageHeader 
        title="Health Records" 
        subtitle="Manage patient health data and vital signs."
      >
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          New Health Record
        </Button>
      </PageHeader>
      
      <div className="mb-6 flex flex-wrap gap-4">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search records..."
            className="pl-8"
          />
        </div>
      </div>
      
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[80px]">ID</TableHead>
              <TableHead>Patient Name</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Blood Pressure</TableHead>
              <TableHead>Heart Rate</TableHead>
              <TableHead>Blood Sugar</TableHead>
              <TableHead>BMI</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {MOCK_HEALTH_RECORDS.map((record) => (
              <TableRow key={record.id}>
                <TableCell className="font-medium">{record.id}</TableCell>
                <TableCell>{record.patientName}</TableCell>
                <TableCell>{record.date}</TableCell>
                <TableCell>{`${record.bloodPressure.systolic}/${record.bloodPressure.diastolic}`}</TableCell>
                <TableCell>{record.heartRate} bpm</TableCell>
                <TableCell>{record.bloodSugar} mg/dL</TableCell>
                <TableCell>{record.bmi}</TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button variant="ghost" size="icon" onClick={() => setSelectedRecord(record)}>
                          <FileText className="h-4 w-4" />
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-[600px]">
                        <DialogHeader>
                          <DialogTitle>Health Record Details</DialogTitle>
                        </DialogHeader>
                        {selectedRecord && (
                          <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <h3 className="text-sm font-medium text-muted-foreground">Record ID</h3>
                                <p>{selectedRecord.id}</p>
                              </div>
                              <div>
                                <h3 className="text-sm font-medium text-muted-foreground">Date</h3>
                                <p>{selectedRecord.date}</p>
                              </div>
                              <div>
                                <h3 className="text-sm font-medium text-muted-foreground">Patient Name</h3>
                                <p>{selectedRecord.patientName}</p>
                              </div>
                              <div>
                                <h3 className="text-sm font-medium text-muted-foreground">Blood Pressure</h3>
                                <p>{`${selectedRecord.bloodPressure.systolic}/${selectedRecord.bloodPressure.diastolic} mmHg`}</p>
                              </div>
                              <div>
                                <h3 className="text-sm font-medium text-muted-foreground">Heart Rate</h3>
                                <p>{`${selectedRecord.heartRate} bpm`}</p>
                              </div>
                              <div>
                                <h3 className="text-sm font-medium text-muted-foreground">Blood Sugar</h3>
                                <p>{`${selectedRecord.bloodSugar} mg/dL`}</p>
                              </div>
                              <div>
                                <h3 className="text-sm font-medium text-muted-foreground">Weight</h3>
                                <p>{`${selectedRecord.weight} kg`}</p>
                              </div>
                              <div>
                                <h3 className="text-sm font-medium text-muted-foreground">Height</h3>
                                <p>{`${selectedRecord.height} cm`}</p>
                              </div>
                              <div>
                                <h3 className="text-sm font-medium text-muted-foreground">BMI</h3>
                                <p>{selectedRecord.bmi}</p>
                              </div>
                            </div>
                            <div>
                              <h3 className="text-sm font-medium text-muted-foreground">Notes</h3>
                              <p className="mt-1">{selectedRecord.notes}</p>
                            </div>
                          </div>
                        )}
                      </DialogContent>
                    </Dialog>
                    <Button variant="ghost" size="icon">
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon">
                      <Download className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon">
                      <Trash className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </AppLayout>
  );
}
