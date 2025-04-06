
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart, LineChart, PieChart } from "lucide-react";
import { 
  CartesianGrid, 
  Legend, 
  Line, 
  LineChart as RechartsLineChart,
  ResponsiveContainer, 
  Tooltip, 
  XAxis, 
  YAxis,
  BarChart as RechartsBarChart,
  Bar,
  PieChart as RechartsPieChart,
  Pie,
  Cell
} from "recharts";

const patientAdmissionsData = [
  { month: 'Jan', admissions: 65, discharges: 40 },
  { month: 'Feb', admissions: 59, discharges: 45 },
  { month: 'Mar', admissions: 80, discharges: 72 },
  { month: 'Apr', admissions: 81, discharges: 79 },
  { month: 'May', admissions: 56, discharges: 60 },
  { month: 'Jun', admissions: 55, discharges: 49 },
  { month: 'Jul', admissions: 40, discharges: 35 },
  { month: 'Aug', admissions: 54, discharges: 50 },
  { month: 'Sep', admissions: 48, discharges: 51 },
  { month: 'Oct', admissions: 69, discharges: 62 },
  { month: 'Nov', admissions: 81, discharges: 76 },
  { month: 'Dec', admissions: 56, discharges: 55 },
];

const revenueTrendData = [
  { month: 'Jan', revenue: 25000 },
  { month: 'Feb', revenue: 32000 },
  { month: 'Mar', revenue: 35000 },
  { month: 'Apr', revenue: 31000 },
  { month: 'May', revenue: 42000 },
  { month: 'Jun', revenue: 43000 },
  { month: 'Jul', revenue: 38000 },
  { month: 'Aug', revenue: 52000 },
  { month: 'Sep', revenue: 54000 },
  { month: 'Oct', revenue: 45000 },
  { month: 'Nov', revenue: 58000 },
  { month: 'Dec', revenue: 62000 },
];

const departmentDistributionData = [
  { name: 'Cardiology', value: 35, color: '#FF6384' },
  { name: 'Orthopedics', value: 25, color: '#36A2EB' },
  { name: 'Neurology', value: 18, color: '#FFCE56' },
  { name: 'Pediatrics', value: 15, color: '#4BC0C0' },
  { name: 'Gynecology', value: 12, color: '#9966FF' },
  { name: 'Others', value: 20, color: '#FF9F40' },
];

const billingsData = [
  { status: 'Paid', amount: 325000 },
  { status: 'Pending', amount: 95000 },
  { status: 'Overdue', amount: 45000 },
];

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

function ReportsPage() {
  const [activeTab, setActiveTab] = useState("patients");

  return (
    <AppLayout>
      <PageHeader heading="Reports" text="Analytics and statistics for hospital metrics" />
      
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <div className="flex justify-between items-center mb-6">
          <TabsList>
            <TabsTrigger value="patients">Patients</TabsTrigger>
            <TabsTrigger value="financial">Financial</TabsTrigger>
            <TabsTrigger value="departments">Departments</TabsTrigger>
            <TabsTrigger value="staff">Staff</TabsTrigger>
          </TabsList>
          
          <Button variant="outline">
            Export Report
          </Button>
        </div>
        
        <TabsContent value="patients" className="mt-0 pt-6 space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Patient Admissions & Discharges</CardTitle>
                  <CardDescription>Monthly trends for current year</CardDescription>
                </div>
                <LineChart className="h-5 w-5 text-muted-foreground" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="h-[350px]">
                <ResponsiveContainer width="100%" height="100%">
                  <RechartsLineChart
                    data={patientAdmissionsData}
                    margin={{
                      top: 5,
                      right: 30,
                      left: 20,
                      bottom: 5,
                    }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line 
                      type="monotone" 
                      dataKey="admissions" 
                      stroke="#8884d8" 
                      activeDot={{ r: 8 }} 
                      name="Admissions"
                    />
                    <Line 
                      type="monotone" 
                      dataKey="discharges" 
                      stroke="#82ca9d" 
                      name="Discharges" 
                    />
                  </RechartsLineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Patient Demographics</CardTitle>
                    <CardDescription>Age group distribution</CardDescription>
                  </div>
                  <BarChart className="h-5 w-5 text-muted-foreground" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <RechartsBarChart
                      data={[
                        { age: '0-10', count: 120 },
                        { age: '11-20', count: 85 },
                        { age: '21-30', count: 170 },
                        { age: '31-40', count: 210 },
                        { age: '41-50', count: 245 },
                        { age: '51-60', count: 198 },
                        { age: '61-70', count: 156 },
                        { age: '71+', count: 112 },
                      ]}
                      margin={{
                        top: 5,
                        right: 30,
                        left: 20,
                        bottom: 5,
                      }}
                    >
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="age" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="count" fill="#8884d8" name="Patients" />
                    </RechartsBarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Gender Distribution</CardTitle>
                    <CardDescription>Patient gender ratio</CardDescription>
                  </div>
                  <PieChart className="h-5 w-5 text-muted-foreground" />
                </div>
              </CardHeader>
              <CardContent className="flex justify-center items-center">
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <RechartsPieChart>
                      <Pie
                        data={[
                          { name: 'Male', value: 580 },
                          { name: 'Female', value: 680 },
                          { name: 'Other', value: 40 },
                        ]}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        <Cell fill="#FF6384" />
                        <Cell fill="#36A2EB" />
                        <Cell fill="#FFCE56" />
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </RechartsPieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        
        <TabsContent value="financial" className="mt-0 pt-6 space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Revenue Trend</CardTitle>
                  <CardDescription>Monthly revenue for current year</CardDescription>
                </div>
                <LineChart className="h-5 w-5 text-muted-foreground" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="h-[350px]">
                <ResponsiveContainer width="100%" height="100%">
                  <RechartsBarChart
                    data={revenueTrendData}
                    margin={{
                      top: 5,
                      right: 30,
                      left: 20,
                      bottom: 5,
                    }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip formatter={(value) => [`₹${value}`, 'Revenue']} />
                    <Legend />
                    <Bar dataKey="revenue" fill="#8884d8" name="Revenue (₹)" />
                  </RechartsBarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Billing Status</CardTitle>
                    <CardDescription>Distribution of payments</CardDescription>
                  </div>
                  <PieChart className="h-5 w-5 text-muted-foreground" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <RechartsPieChart>
                      <Pie
                        data={billingsData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="amount"
                        nameKey="status"
                      >
                        <Cell fill="#4CAF50" />
                        <Cell fill="#FFC107" />
                        <Cell fill="#F44336" />
                      </Pie>
                      <Tooltip formatter={(value) => [`₹${value}`, 'Amount']} />
                      <Legend />
                    </RechartsPieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Revenue Sources</CardTitle>
                    <CardDescription>Distribution by service type</CardDescription>
                  </div>
                  <BarChart className="h-5 w-5 text-muted-foreground" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <RechartsBarChart
                      data={[
                        { service: 'Consultations', amount: 120000 },
                        { service: 'Treatments', amount: 240000 },
                        { service: 'Surgeries', amount: 350000 },
                        { service: 'Lab Tests', amount: 180000 },
                        { service: 'Pharmacy', amount: 150000 },
                      ]}
                      layout="vertical"
                      margin={{
                        top: 5,
                        right: 30,
                        left: 60,
                        bottom: 5,
                      }}
                    >
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" />
                      <YAxis dataKey="service" type="category" />
                      <Tooltip formatter={(value) => [`₹${value}`, 'Amount']} />
                      <Legend />
                      <Bar dataKey="amount" fill="#82ca9d" name="Revenue (₹)" />
                    </RechartsBarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        
        <TabsContent value="departments" className="mt-0 pt-6 space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Department Distribution</CardTitle>
                  <CardDescription>Patient visits by department</CardDescription>
                </div>
                <PieChart className="h-5 w-5 text-muted-foreground" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="h-[350px]">
                <ResponsiveContainer width="100%" height="100%">
                  <RechartsPieChart>
                    <Pie
                      data={departmentDistributionData}
                      cx="50%"
                      cy="50%"
                      labelLine={true}
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                      outerRadius={130}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {departmentDistributionData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </RechartsPieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Department Performance</CardTitle>
                  <CardDescription>Patient satisfaction scores</CardDescription>
                </div>
                <BarChart className="h-5 w-5 text-muted-foreground" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="h-[350px]">
                <ResponsiveContainer width="100%" height="100%">
                  <RechartsBarChart
                    data={[
                      { department: 'Cardiology', score: 4.8 },
                      { department: 'Orthopedics', score: 4.6 },
                      { department: 'Neurology', score: 4.7 },
                      { department: 'Pediatrics', score: 4.9 },
                      { department: 'Gynecology', score: 4.5 },
                      { department: 'Dermatology', score: 4.4 },
                      { department: 'Ophthalmology', score: 4.7 },
                      { department: 'Psychiatry', score: 4.3 },
                    ]}
                    margin={{
                      top: 5,
                      right: 30,
                      left: 20,
                      bottom: 5,
                    }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="department" />
                    <YAxis domain={[0, 5]} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="score" fill="#8884d8" name="Satisfaction (0-5)" />
                  </RechartsBarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="staff" className="mt-0 pt-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Staff Distribution</CardTitle>
                    <CardDescription>By role and department</CardDescription>
                  </div>
                  <PieChart className="h-5 w-5 text-muted-foreground" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <RechartsPieChart>
                      <Pie
                        data={[
                          { name: 'Doctors', value: 45 },
                          { name: 'Nurses', value: 85 },
                          { name: 'Admin', value: 20 },
                          { name: 'Support', value: 35 },
                          { name: 'Others', value: 25 },
                        ]}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {COLORS.map((color, index) => (
                          <Cell key={`cell-${index}`} fill={color} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </RechartsPieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Staff Performance</CardTitle>
                    <CardDescription>Average patient ratings</CardDescription>
                  </div>
                  <BarChart className="h-5 w-5 text-muted-foreground" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <RechartsBarChart
                      data={[
                        { role: 'Doctors', rating: 4.7 },
                        { role: 'Nurses', rating: 4.8 },
                        { role: 'Lab Techs', rating: 4.5 },
                        { role: 'Admin', rating: 4.2 },
                        { role: 'Support', rating: 4.4 },
                      ]}
                      margin={{
                        top: 5,
                        right: 30,
                        left: 20,
                        bottom: 5,
                      }}
                    >
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="role" />
                      <YAxis domain={[0, 5]} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="rating" fill="#82ca9d" name="Rating (0-5)" />
                    </RechartsBarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
          
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Staff Workload</CardTitle>
                  <CardDescription>Average patients per staff member</CardDescription>
                </div>
                <LineChart className="h-5 w-5 text-muted-foreground" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <RechartsLineChart
                    data={[
                      { month: 'Jan', doctors: 12, nurses: 8 },
                      { month: 'Feb', doctors: 14, nurses: 9 },
                      { month: 'Mar', doctors: 18, nurses: 12 },
                      { month: 'Apr', doctors: 20, nurses: 13 },
                      { month: 'May', doctors: 15, nurses: 10 },
                      { month: 'Jun', doctors: 13, nurses: 8 },
                      { month: 'Jul', doctors: 11, nurses: 7 },
                      { month: 'Aug', doctors: 13, nurses: 9 },
                      { month: 'Sep', doctors: 15, nurses: 11 },
                      { month: 'Oct', doctors: 17, nurses: 12 },
                      { month: 'Nov', doctors: 19, nurses: 14 },
                      { month: 'Dec', doctors: 16, nurses: 11 },
                    ]}
                    margin={{
                      top: 5,
                      right: 30,
                      left: 20,
                      bottom: 5,
                    }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line 
                      type="monotone" 
                      dataKey="doctors" 
                      stroke="#8884d8" 
                      name="Patients per Doctor" 
                    />
                    <Line 
                      type="monotone" 
                      dataKey="nurses" 
                      stroke="#82ca9d" 
                      name="Patients per Nurse" 
                    />
                  </RechartsLineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </AppLayout>
  );
}

export default ReportsPage;
