
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { Search, BookOpen, FileQuestion, Video, HelpCircle, Check, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";

export default function HelpPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("faq");
  
  const faqs = [
    {
      category: "General",
      questions: [
        {
          question: "How do I navigate the system?",
          answer: "The main navigation is located on the left sidebar. You can click on different menu items to access various sections of the hospital management system. On mobile devices, you can toggle the sidebar by clicking the menu icon."
        },
        {
          question: "How do I update my profile information?",
          answer: "Go to the Settings page by clicking on your profile picture in the top right corner and selecting 'Settings'. From there, you can update your personal information, change your password, and manage notification preferences."
        },
        {
          question: "Can I customize the dashboard?",
          answer: "Currently, the dashboard displays standard information relevant to your role. Customization features may be added in future updates."
        }
      ]
    },
    {
      category: "Appointments",
      questions: [
        {
          question: "How do I schedule a new appointment?",
          answer: "Navigate to the Appointments page, click on 'Add Appointment', fill in the required patient information, select a doctor, choose an available date and time slot, and click 'Schedule'."
        },
        {
          question: "How do I reschedule or cancel an appointment?",
          answer: "From the Appointments page, find the appointment you wish to modify, click on the '...' menu, then select 'Reschedule' or 'Cancel'. For rescheduling, you'll need to select a new date and time."
        },
        {
          question: "Can I set recurring appointments?",
          answer: "This feature is not currently available but is planned for a future update."
        }
      ]
    },
    {
      category: "Patients",
      questions: [
        {
          question: "How do I add a new patient?",
          answer: "Go to the Patients page, click on 'Add Patient', fill in the required information, and click 'Save'. The patient will be added to the system and you can then access their profile."
        },
        {
          question: "How do I update patient information?",
          answer: "Navigate to the Patients page, search for the patient, click on their name to view their profile, then click 'Edit' to update their information."
        },
        {
          question: "How do I view a patient's medical history?",
          answer: "From the Patients page, click on the patient's name to access their profile. The medical history tab will show all previous visits, diagnoses, treatments, and prescriptions."
        }
      ]
    },
    {
      category: "Billing",
      questions: [
        {
          question: "How do I generate a new bill?",
          answer: "Go to the Billing page, click on 'New Billing', select the patient, add the services or items provided, enter payment details if applicable, and click 'Generate Bill'."
        },
        {
          question: "How do I apply insurance coverage to a bill?",
          answer: "When creating a new bill or editing an existing one, there's an 'Insurance' section where you can select the patient's insurance provider, enter policy details, and specify the coverage amount."
        },
        {
          question: "Can patients pay bills online?",
          answer: "This feature is currently in development. For now, bills must be paid in person at the hospital or via bank transfer."
        }
      ]
    },
    {
      category: "Pharmacy",
      questions: [
        {
          question: "How do I check medication availability?",
          answer: "Navigate to the Pharmacy page and select the Inventory tab. You can search for medications and check their availability status."
        },
        {
          question: "How do I dispense medication for a prescription?",
          answer: "From the Pharmacy page, go to the Prescriptions tab, find the prescription, click 'Dispense', verify the medications, and click 'Confirm'."
        },
        {
          question: "How do I request new stock from the main inventory?",
          answer: "In the Pharmacy page, go to the Inventory tab, click 'Request Medications', select the items needed, specify quantities, and submit the request."
        }
      ]
    }
  ];

  const filteredFaqs = faqs.map(category => ({
    ...category,
    questions: category.questions.filter(q => 
      q.question.toLowerCase().includes(searchTerm.toLowerCase()) || 
      q.answer.toLowerCase().includes(searchTerm.toLowerCase())
    )
  })).filter(category => category.questions.length > 0);

  const tutorials = [
    {
      title: "Getting Started with Health Nexus",
      description: "Learn the basics of navigating the system and setting up your profile",
      type: "video",
      duration: "5 min"
    },
    {
      title: "Managing Patient Records",
      description: "A comprehensive guide to creating and updating patient information",
      type: "document",
      duration: "10 min"
    },
    {
      title: "Scheduling and Managing Appointments",
      description: "Learn how to efficiently schedule, reschedule, and cancel appointments",
      type: "interactive",
      duration: "7 min"
    },
    {
      title: "Pharmacy Inventory Management",
      description: "How to track medication stock and process prescription requests",
      type: "document",
      duration: "8 min"
    },
    {
      title: "Generating Billing Reports",
      description: "Step-by-step guide to creating and managing patient bills",
      type: "video",
      duration: "6 min"
    }
  ];

  const filteredTutorials = tutorials.filter(tutorial =>
    tutorial.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    tutorial.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <AppLayout>
      <PageHeader
        title="Help & Documentation"
        subtitle="Get assistance and learn how to use the system"
      />
      
      <div className="space-y-6">
        <div className="relative w-full max-w-lg mx-auto">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search help topics..."
            className="pl-10"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid grid-cols-3 w-full md:w-[400px] mx-auto">
            <TabsTrigger value="faq">
              <FileQuestion className="h-4 w-4 mr-2" />
              FAQs
            </TabsTrigger>
            <TabsTrigger value="tutorials">
              <BookOpen className="h-4 w-4 mr-2" />
              Tutorials
            </TabsTrigger>
            <TabsTrigger value="support">
              <HelpCircle className="h-4 w-4 mr-2" />
              Support
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="faq" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Frequently Asked Questions</CardTitle>
                <CardDescription>
                  Find answers to common questions about using the system
                </CardDescription>
              </CardHeader>
              <CardContent>
                {filteredFaqs.length > 0 ? (
                  <ScrollArea className="h-[600px] pr-4">
                    <div className="space-y-6">
                      {filteredFaqs.map((category, index) => (
                        <div key={index} className="space-y-2">
                          <h3 className="text-lg font-semibold">{category.category}</h3>
                          <Accordion type="single" collapsible className="w-full">
                            {category.questions.map((faq, faqIndex) => (
                              <AccordionItem key={faqIndex} value={`${category.category}-${faqIndex}`}>
                                <AccordionTrigger className="text-left">
                                  {faq.question}
                                </AccordionTrigger>
                                <AccordionContent>
                                  <p className="text-muted-foreground">{faq.answer}</p>
                                </AccordionContent>
                              </AccordionItem>
                            ))}
                          </Accordion>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    {searchTerm ? 
                      "No FAQs matching your search query" : 
                      "No FAQs available"}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="tutorials" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Tutorials & Guides</CardTitle>
                <CardDescription>
                  Learn how to use the system with step-by-step guides
                </CardDescription>
              </CardHeader>
              <CardContent>
                {filteredTutorials.length > 0 ? (
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredTutorials.map((tutorial, index) => (
                      <Card key={index} className="overflow-hidden">
                        <div className="bg-muted h-40 flex items-center justify-center">
                          {tutorial.type === "video" ? (
                            <Video className="h-12 w-12 text-primary opacity-70" />
                          ) : tutorial.type === "interactive" ? (
                            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-primary/10">
                              <HelpCircle className="h-8 w-8 text-primary opacity-70" />
                            </div>
                          ) : (
                            <BookOpen className="h-12 w-12 text-primary opacity-70" />
                          )}
                        </div>
                        <CardContent className="p-4">
                          <div className="flex justify-between items-start mb-2">
                            <Badge variant="outline" className="mb-2">
                              {tutorial.type}
                            </Badge>
                            <span className="text-xs text-muted-foreground">{tutorial.duration}</span>
                          </div>
                          <h3 className="font-semibold mb-1">{tutorial.title}</h3>
                          <p className="text-sm text-muted-foreground mb-4">{tutorial.description}</p>
                          <Button size="sm" className="w-full">View Tutorial</Button>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    {searchTerm ? 
                      "No tutorials matching your search query" : 
                      "No tutorials available"}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="support" className="mt-6">
            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Contact Support</CardTitle>
                  <CardDescription>
                    Get in touch with our support team for assistance
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <h3 className="font-semibold">Email Support</h3>
                    <p className="text-sm text-muted-foreground">
                      Send us an email at support@healthnexus.com
                    </p>
                  </div>
                  <div className="space-y-2">
                    <h3 className="font-semibold">Phone Support</h3>
                    <p className="text-sm text-muted-foreground">
                      Call us at +91 1800-123-4567<br />
                      Monday to Friday: 9:00 AM - 6:00 PM<br />
                      Saturday: 9:00 AM - 1:00 PM
                    </p>
                  </div>
                  <Button className="w-full" asChild>
                    <a href="/support">Create Support Ticket</a>
                  </Button>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle>System Status</CardTitle>
                  <CardDescription>
                    Check the current status of system services
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="font-medium">Main Application</span>
                      <div className="flex items-center text-green-600">
                        <Check className="h-4 w-4 mr-1" />
                        Operational
                      </div>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="font-medium">Database Services</span>
                      <div className="flex items-center text-green-600">
                        <Check className="h-4 w-4 mr-1" />
                        Operational
                      </div>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="font-medium">Authentication System</span>
                      <div className="flex items-center text-green-600">
                        <Check className="h-4 w-4 mr-1" />
                        Operational
                      </div>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="font-medium">File Storage</span>
                      <div className="flex items-center text-amber-500">
                        <X className="h-4 w-4 mr-1" />
                        Partial Outage
                      </div>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="font-medium">API Services</span>
                      <div className="flex items-center text-green-600">
                        <Check className="h-4 w-4 mr-1" />
                        Operational
                      </div>
                    </div>
                    <div className="text-xs text-muted-foreground mt-4">
                      Last updated: 2025-04-13 09:45 AM
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
