
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { 
  PlusCircle, 
  Inbox,
  Search,
  MessageCircleQuestion,
  CheckCircle2,
  Clock, 
  AlertCircle,
  ChevronRight,
  Loader2
} from "lucide-react";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle,
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type SupportTicket = {
  id: string;
  user_id: string;
  subject: string;
  description: string;
  status: string;
  priority: string | null;
  created_at: string | null;
  updated_at: string | null;
  messages?: SupportTicketMessage[];
};

type SupportTicketMessage = {
  id: string;
  ticket_id: string;
  user_id: string;
  message: string;
  created_at: string | null;
  user_name?: string;
};

function SupportPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [isNewTicketOpen, setIsNewTicketOpen] = useState(false);
  const [isViewTicketOpen, setIsViewTicketOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [newMessage, setNewMessage] = useState("");
  const [activeTab, setActiveTab] = useState("all");

  // Fetch user's support tickets
  const { data: tickets, isLoading: ticketsLoading } = useQuery({
    queryKey: ["support-tickets", user?.id],
    queryFn: async () => {
      if (!user) return [];

      const { data, error } = await supabase
        .from("support_tickets")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) {
        toast.error("Failed to fetch support tickets");
        throw error;
      }

      return data as SupportTicket[];
    },
    enabled: !!user,
  });

  // Create new ticket mutation
  const createTicket = useMutation({
    mutationFn: async (ticketData: { subject: string; description: string; priority: string }) => {
      if (!user) throw new Error("User not authenticated");
      
      const { data, error } = await supabase
        .from("support_tickets")
        .insert([{
          user_id: user.id,
          subject: ticketData.subject,
          description: ticketData.description,
          priority: ticketData.priority,
          status: "open",
        }])
        .select();
      
      if (error) {
        console.error("Error creating support ticket:", error);
        throw error;
      }
      
      return data[0] as SupportTicket;
    },
    onSuccess: (data) => {
      toast.success("Support ticket created successfully");
      setIsNewTicketOpen(false);
      form.reset();
      queryClient.invalidateQueries({ queryKey: ["support-tickets", user?.id] });
      
      // Automatically open the newly created ticket
      setSelectedTicket(data);
      setIsViewTicketOpen(true);
    },
    onError: (error) => {
      console.error("Error creating support ticket:", error);
      toast.error("Failed to create support ticket");
    },
  });

  // Add message to ticket mutation
  const addMessage = useMutation({
    mutationFn: async ({ ticketId, message }: { ticketId: string; message: string }) => {
      if (!user) throw new Error("User not authenticated");
      
      const { data, error } = await supabase
        .from("support_ticket_messages")
        .insert([{
          ticket_id: ticketId,
          user_id: user.id,
          message: message,
        }])
        .select();
      
      if (error) {
        toast.error("Failed to send message");
        throw error;
      }
      
      return data[0] as SupportTicketMessage;
    },
    onSuccess: () => {
      toast.success("Message sent successfully");
      setNewMessage("");
      queryClient.invalidateQueries({ queryKey: ["support-ticket", selectedTicket?.id] });
    },
    onError: (error) => {
      console.error("Error sending message:", error);
      toast.error("Failed to send message");
    },
  });

  // Fetch ticket details and messages
  const { data: ticketDetails, isLoading: ticketDetailsLoading } = useQuery({
    queryKey: ["support-ticket", selectedTicket?.id],
    queryFn: async () => {
      if (!selectedTicket?.id) return null;

      // Fetch ticket
      const { data: ticketData, error: ticketError } = await supabase
        .from("support_tickets")
        .select("*")
        .eq("id", selectedTicket.id)
        .single();

      if (ticketError) {
        toast.error("Failed to fetch ticket details");
        throw ticketError;
      }

      // Fetch ticket messages
      const { data: messagesData, error: messagesError } = await supabase
        .from("support_ticket_messages")
        .select("*")
        .eq("ticket_id", selectedTicket.id)
        .order("created_at", { ascending: true });

      if (messagesError) {
        toast.error("Failed to fetch ticket messages");
        throw messagesError;
      }

      return {
        ...ticketData,
        messages: messagesData,
      } as SupportTicket;
    },
    enabled: !!selectedTicket?.id && isViewTicketOpen,
  });

  // Form for creating a new ticket
  const form = useForm({
    defaultValues: {
      subject: "",
      description: "",
      priority: "medium",
    },
  });

  // Form submission handler for new ticket
  const onSubmit = async (values: any) => {
    try {
      await createTicket.mutateAsync(values);
    } catch (error) {
      console.error("Error submitting form:", error);
    }
  };

  // Handle sending a message in the ticket view
  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedTicket?.id) return;
    
    try {
      await addMessage.mutateAsync({
        ticketId: selectedTicket.id,
        message: newMessage,
      });
    } catch (error) {
      console.error("Error sending message:", error);
    }
  };

  // Handle viewing a ticket
  const handleViewTicket = (ticket: SupportTicket) => {
    setSelectedTicket(ticket);
    setIsViewTicketOpen(true);
  };

  // Filter tickets based on search term and active tab
  const filteredTickets = tickets?.filter(ticket => {
    const matchesSearch = 
      ticket.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ticket.description.toLowerCase().includes(searchTerm.toLowerCase());
      
    if (activeTab === "all") return matchesSearch;
    return matchesSearch && ticket.status === activeTab;
  });

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "open":
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case "in-progress":
        return <MessageCircleQuestion className="h-4 w-4 text-blue-500" />;
      case "resolved":
        return <CheckCircle2 className="h-4 w-4 text-green-500" />;
      case "closed":
        return <CheckCircle2 className="h-4 w-4 text-gray-500" />;
      default:
        return <AlertCircle className="h-4 w-4 text-red-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "open":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
      case "in-progress":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300";
      case "resolved":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
      case "closed":
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300";
      default:
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
    }
  };

  const getPriorityColor = (priority: string | null) => {
    switch (priority) {
      case "high":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      case "medium":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
      case "low":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300";
    }
  };

  return (
    <AppLayout>
      <PageHeader title="Support" subtitle="Get help and assistance" />
      
      <div className="grid grid-cols-1 gap-6">
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="mb-2">Support Tickets</CardTitle>
              <CardDescription>
                Create and manage your support tickets
              </CardDescription>
            </div>
            <div className="mt-4 sm:mt-0">
              <Button onClick={() => setIsNewTicketOpen(true)}>
                <PlusCircle className="mr-2 h-4 w-4" />
                New Ticket
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full sm:w-auto">
                  <TabsList>
                    <TabsTrigger value="all">All</TabsTrigger>
                    <TabsTrigger value="open">Open</TabsTrigger>
                    <TabsTrigger value="in-progress">In Progress</TabsTrigger>
                    <TabsTrigger value="resolved">Resolved</TabsTrigger>
                  </TabsList>
                </Tabs>
                
                <div className="relative w-full sm:w-[300px]">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search tickets..."
                    className="pl-8"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>
              
              {ticketsLoading ? (
                <div className="text-center py-8">
                  <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
                  <p className="mt-2 text-sm text-muted-foreground">Loading tickets...</p>
                </div>
              ) : filteredTickets && filteredTickets.length > 0 ? (
                <div className="border rounded-md overflow-hidden">
                  <div className="grid grid-cols-[1fr_auto_auto_auto] gap-4 px-4 py-3 bg-muted text-sm font-medium">
                    <div>Subject</div>
                    <div>Status</div>
                    <div>Priority</div>
                    <div>Created</div>
                  </div>
                  <div className="divide-y">
                    {filteredTickets.map((ticket) => (
                      <div 
                        key={ticket.id}
                        className="grid grid-cols-[1fr_auto_auto_auto] gap-4 px-4 py-3 hover:bg-muted/50 cursor-pointer items-center"
                        onClick={() => handleViewTicket(ticket)}
                      >
                        <div className="flex items-center gap-2">
                          <Inbox className="h-4 w-4 text-primary" />
                          <span className="font-medium">{ticket.subject}</span>
                        </div>
                        <div>
                          <Badge className={getStatusColor(ticket.status)}>
                            <div className="flex items-center gap-1">
                              {getStatusIcon(ticket.status)}
                              <span className="capitalize">{ticket.status}</span>
                            </div>
                          </Badge>
                        </div>
                        <div>
                          <Badge className={getPriorityColor(ticket.priority)}>
                            <span className="capitalize">{ticket.priority || "Medium"}</span>
                          </Badge>
                        </div>
                        <div className="text-sm text-muted-foreground flex items-center justify-between gap-2">
                          {ticket.created_at 
                            ? format(new Date(ticket.created_at), 'dd/MM/yyyy') 
                            : '—'}
                          <ChevronRight className="h-4 w-4" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 space-y-2">
                  <p className="text-muted-foreground">
                    {searchTerm 
                      ? "No tickets found matching your search criteria" 
                      : "You haven't created any support tickets yet"}
                  </p>
                  {!searchTerm && (
                    <Button onClick={() => setIsNewTicketOpen(true)}>
                      Create Your First Support Ticket
                    </Button>
                  )}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
        
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Frequently Asked Questions</CardTitle>
              <CardDescription>
                Find answers to common questions
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="space-y-2">
                  <h3 className="font-medium">How do I schedule an appointment?</h3>
                  <p className="text-sm text-muted-foreground">
                    You can schedule appointments through the Appointments page or by contacting the reception.
                  </p>
                </div>
                <div className="space-y-2">
                  <h3 className="font-medium">How can I update my personal information?</h3>
                  <p className="text-sm text-muted-foreground">
                    Visit the Settings page to update your personal information and contact details.
                  </p>
                </div>
                <div className="space-y-2">
                  <h3 className="font-medium">How do I view my medical records?</h3>
                  <p className="text-sm text-muted-foreground">
                    Your medical records can be accessed from the Health Records page.
                  </p>
                </div>
                <Button variant="outline" className="w-full mt-2">
                  View All FAQs
                </Button>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Contact Us</CardTitle>
              <CardDescription>
                Reach out to our support team
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="space-y-2">
                  <h3 className="font-medium">Support Email</h3>
                  <p className="text-sm">support@healthnexus.com</p>
                </div>
                <div className="space-y-2">
                  <h3 className="font-medium">Helpline</h3>
                  <p className="text-sm">+91 1800-123-4567</p>
                </div>
                <div className="space-y-2">
                  <h3 className="font-medium">Operating Hours</h3>
                  <p className="text-sm text-muted-foreground">
                    Monday to Friday: 9:00 AM - 6:00 PM
                    <br />
                    Saturday: 9:00 AM - 1:00 PM
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Helpful Resources</CardTitle>
              <CardDescription>
                Documentation and guides to help you
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Button variant="outline" className="w-full justify-start">
                  User Guide
                </Button>
                <Button variant="outline" className="w-full justify-start">
                  System Tutorials
                </Button>
                <Button variant="outline" className="w-full justify-start">
                  Common Issues & Fixes
                </Button>
                <Button variant="outline" className="w-full justify-start">
                  Privacy Policy
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* New Ticket Dialog */}
      <Dialog open={isNewTicketOpen} onOpenChange={setIsNewTicketOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Create Support Ticket</DialogTitle>
            <DialogDescription>
              Please provide details about the issue you're experiencing
            </DialogDescription>
          </DialogHeader>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="subject"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Subject</FormLabel>
                    <FormControl>
                      <Input required {...field} />
                    </FormControl>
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
                        required 
                        className="min-h-[150px]" 
                        placeholder="Please describe the issue in detail..."
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Priority</FormLabel>
                    <FormControl>
                      <RadioGroup
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        className="flex flex-col sm:flex-row gap-4"
                      >
                        <FormItem className="flex items-center space-x-3 space-y-0">
                          <FormControl>
                            <RadioGroupItem value="low" />
                          </FormControl>
                          <FormLabel className="font-normal">
                            Low
                          </FormLabel>
                        </FormItem>
                        <FormItem className="flex items-center space-x-3 space-y-0">
                          <FormControl>
                            <RadioGroupItem value="medium" />
                          </FormControl>
                          <FormLabel className="font-normal">
                            Medium
                          </FormLabel>
                        </FormItem>
                        <FormItem className="flex items-center space-x-3 space-y-0">
                          <FormControl>
                            <RadioGroupItem value="high" />
                          </FormControl>
                          <FormLabel className="font-normal">
                            High
                          </FormLabel>
                        </FormItem>
                      </RadioGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsNewTicketOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createTicket.isPending}>
                  {createTicket.isPending ? (
                    <>Creating... <Loader2 className="ml-2 h-4 w-4 animate-spin" /></>
                  ) : (
                    "Create Ticket"
                  )}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* View Ticket Dialog */}
      <Dialog 
        open={isViewTicketOpen} 
        onOpenChange={(open) => {
          setIsViewTicketOpen(open);
          if (!open) setSelectedTicket(null);
        }}
      >
        <DialogContent className="sm:max-w-[700px] max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="text-xl">
              {ticketDetails?.subject || selectedTicket?.subject}
            </DialogTitle>
            <DialogDescription className="flex flex-wrap gap-2 items-center mt-2">
              <Badge className={getStatusColor(ticketDetails?.status || selectedTicket?.status || "open")}>
                <div className="flex items-center gap-1">
                  {getStatusIcon(ticketDetails?.status || selectedTicket?.status || "open")}
                  <span className="capitalize">{ticketDetails?.status || selectedTicket?.status}</span>
                </div>
              </Badge>
              
              <Badge className={getPriorityColor(ticketDetails?.priority || selectedTicket?.priority)}>
                <span className="capitalize">
                  {ticketDetails?.priority || selectedTicket?.priority || "Medium"} Priority
                </span>
              </Badge>
              
              <span className="text-sm text-muted-foreground">
                Created: {
                  (ticketDetails?.created_at || selectedTicket?.created_at) 
                    ? format(new Date(ticketDetails?.created_at || selectedTicket?.created_at || ""), 'dd/MM/yyyy HH:mm') 
                    : '—'
                }
              </span>
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 overflow-y-auto py-4">
            {ticketDetailsLoading ? (
              <div className="text-center py-4">
                <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
                <p className="mt-2 text-sm text-muted-foreground">Loading ticket details...</p>
              </div>
            ) : (
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Description</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="whitespace-pre-wrap">
                      {ticketDetails?.description || selectedTicket?.description}
                    </p>
                  </CardContent>
                </Card>
                
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Conversation</h3>
                  
                  {ticketDetails?.messages && ticketDetails.messages.length > 0 ? (
                    <div className="space-y-4">
                      {ticketDetails.messages.map((message) => (
                        <div 
                          key={message.id} 
                          className={`p-4 rounded-lg border ${
                            message.user_id === user?.id 
                              ? 'border-primary/20 bg-primary/5' 
                              : 'border-muted'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <div className="font-medium">
                              {message.user_id === user?.id ? 'You' : 'Support Team'}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {message.created_at 
                                ? format(new Date(message.created_at), 'dd/MM/yyyy HH:mm') 
                                : ''}
                            </div>
                          </div>
                          <p className="whitespace-pre-wrap">{message.message}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-4 text-muted-foreground">
                      No messages yet. Start the conversation by sending a message.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
          
          <div className="border-t pt-4 mt-auto">
            <div className="flex flex-col space-y-4">
              <Textarea
                placeholder="Type your reply here..."
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                className="min-h-[100px]"
              />
              <div className="flex justify-between">
                <Select 
                  value={ticketDetails?.status || selectedTicket?.status || "open"} 
                  disabled
                >
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="open">Open</SelectItem>
                    <SelectItem value="in-progress">In Progress</SelectItem>
                    <SelectItem value="resolved">Resolved</SelectItem>
                    <SelectItem value="closed">Closed</SelectItem>
                  </SelectContent>
                </Select>
                
                <div className="space-x-2">
                  <Button 
                    variant="outline" 
                    onClick={() => setIsViewTicketOpen(false)}
                  >
                    Close
                  </Button>
                  <Button
                    onClick={handleSendMessage}
                    disabled={!newMessage.trim() || addMessage.isPending}
                  >
                    {addMessage.isPending ? (
                      <>Sending... <Loader2 className="ml-2 h-4 w-4 animate-spin" /></>
                    ) : (
                      "Send Message"
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}

export default SupportPage;
