
import { useState, useEffect } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { 
  PlusCircle, 
  Inbox,
  Search,
  CheckCheck, 
  Clock, 
  AlertCircle,
  Users,
  UserRound,
  Send,
  Filter,
  Loader2
} from "lucide-react";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle,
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
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useAuth } from "@/contexts/AuthContext";

type Staff = {
  id: string;
  name: string;
  email: string;
  department: string;
  designation: string;
  user_id?: string;
};

type Message = {
  id: string;
  sender_id: string;
  recipient_id: string;
  subject: string | null;
  content: string;
  is_read: boolean | null;
  created_at: string | null;
  updated_at: string | null;
  sender_name?: string;
  recipient_name?: string;
};

export default function MessagesPage() {
  const { user } = useAuth();
  const [selectedStaff, setSelectedStaff] = useState<Staff | null>(null);
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);
  const [activeTab, setActiveTab] = useState("inbox");
  const [searchTerm, setSearchTerm] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState<string | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const queryClient = useQueryClient();

  useEffect(() => {
    // Check if user is authenticated after a short delay
    const timer = setTimeout(() => {
      setAuthChecking(false);
    }, 1000);
    
    return () => clearTimeout(timer);
  }, [user]);

  // Get current staff user info
  const { data: currentStaff, isLoading: staffLoading } = useQuery({
    queryKey: ["current-staff", user?.id],
    queryFn: async () => {
      if (!user) return null;
      
      const { data, error } = await supabase
        .from("staff")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();
        
      if (error) {
        console.error("Error fetching current staff:", error);
        return null;
      }
      
      return data as Staff;
    },
    enabled: !!user,
  });
  
  const currentUserId = currentStaff?.id || null;

  const { data: staff, isLoading: contactsLoading } = useQuery({
    queryKey: ["staff"],
    queryFn: async () => {
      // Get all staff including doctors
      const { data, error } = await supabase
        .from("staff")
        .select("*")
        .order("name");
      
      if (error) {
        toast.error("Failed to load staff contacts");
        throw error;
      }
      
      return data as Staff[];
    },
    enabled: !!currentStaff,
  });

  const { data: departments } = useQuery({
    queryKey: ["departments"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("staff")
        .select("department")
        .order("department");
      
      if (error) {
        toast.error("Failed to load departments");
        throw error;
      }
      
      const uniqueDepartments = [...new Set(data.map(item => item.department))];
      return uniqueDepartments;
    },
    enabled: !!currentStaff,
  });

  const { data: messages, isLoading } = useQuery({
    queryKey: ["messages", activeTab, currentUserId],
    queryFn: async () => {
      if (!currentUserId) {
        return [];
      }
      
      let query = supabase
        .from("messages")
        .select("*, sender:sender_id(name), recipient:recipient_id(name)");

      if (activeTab === "inbox") {
        query = query.eq("recipient_id", currentUserId);
      } else if (activeTab === "sent") {
        query = query.eq("sender_id", currentUserId);
      }
      
      query = query.order("created_at", { ascending: false });
      
      const { data, error } = await query;
      
      if (error) {
        toast.error("Failed to load messages");
        throw error;
      }
      
      return data.map((message: any) => ({
        ...message,
        sender_name: message.sender?.name || "Unknown",
        recipient_name: message.recipient?.name || "Unknown"
      })) as Message[];
    },
    enabled: !!currentUserId,
  });

  const markAsRead = useMutation({
    mutationFn: async (messageId: string) => {
      const { error } = await supabase
        .from("messages")
        .update({ is_read: true })
        .eq("id", messageId);
      
      if (error) {
        toast.error("Failed to mark message as read");
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["messages"] });
    },
  });

  const sendMessage = useMutation({
    mutationFn: async (data: any) => {
      if (!currentUserId) {
        toast.error("You need to be logged in as staff to send messages");
        throw new Error("Not logged in as staff");
      }
      
      const { error } = await supabase
        .from("messages")
        .insert({
          sender_id: currentUserId,
          recipient_id: data.recipient_id,
          subject: data.subject,
          content: data.content,
          is_read: false,
          created_at: new Date().toISOString(),
        });
      
      if (error) {
        toast.error("Failed to send message");
        throw error;
      }
    },
    onSuccess: () => {
      toast.success("Message sent successfully");
      form.reset();
      setSelectedStaff(null);
      queryClient.invalidateQueries({ queryKey: ["messages"] });
    },
  });

  const form = useForm({
    defaultValues: {
      recipient_id: "",
      subject: "",
      content: "",
    },
  });

  useEffect(() => {
    if (selectedStaff) {
      form.setValue("recipient_id", selectedStaff.id);
    }
  }, [selectedStaff, form]);

  useEffect(() => {
    if (selectedMessage && !selectedMessage.is_read) {
      markAsRead.mutate(selectedMessage.id);
    }
  }, [selectedMessage]);

  const handleSelectMessage = (message: Message) => {
    setSelectedMessage(message);
  };

  const handleSendMessage = (data: any) => {
    sendMessage.mutate(data);
  };

  const filteredStaff = staff?.filter((person) => {
    // Exclude current user from contact list
    if (person.id === currentUserId) return false;
    
    const nameMatch = person.name.toLowerCase().includes(searchTerm.toLowerCase());
    const departmentMatch = !departmentFilter || person.department === departmentFilter;
    return nameMatch && departmentMatch;
  });

  if (authChecking || staffLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </AppLayout>
    );
  }

  if (!currentStaff && !staffLoading) {
    return (
      <AppLayout>
        <PageHeader
          title="Messages"
          subtitle="Staff communications and inbox"
        />
        <div className="flex flex-col items-center justify-center h-64 text-center p-4">
          <AlertCircle className="h-12 w-12 text-amber-500 mb-4" />
          <h3 className="text-xl font-semibold mb-2">Staff Account Required</h3>
          <p className="text-muted-foreground mb-4">
            You need to be logged in with a staff account to access the messaging system.
            Please log in with a staff account or contact your administrator to assign you a staff role.
          </p>
          <Button asChild>
            <a href="/settings">Go to Settings</a>
          </Button>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <PageHeader
        title="Messages"
        subtitle="Staff communications and inbox"
      />
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-1">
          <CardContent className="p-4">
            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <div className="relative flex-1">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input 
                    placeholder="Search contacts..." 
                    className="pl-8" 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <Select
                  value={departmentFilter || "all"}
                  onValueChange={(value) => setDepartmentFilter(value === "all" ? null : value)}
                >
                  <SelectTrigger className="w-[120px]">
                    <Filter className="h-4 w-4 mr-2" />
                    <span>{departmentFilter || "Filter"}</span>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Departments</SelectItem>
                    {departments?.map((dept) => (
                      <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="border rounded-md h-[calc(100vh-300px)] overflow-auto">
                {contactsLoading ? (
                  <div className="flex items-center justify-center h-full">
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  </div>
                ) : filteredStaff && filteredStaff.length > 0 ? (
                  <div className="space-y-1 p-2">
                    {filteredStaff.map((staffMember) => (
                      <div
                        key={staffMember.id}
                        onClick={() => setSelectedStaff(staffMember)}
                        className={`flex items-center p-2 rounded-md cursor-pointer hover:bg-muted ${selectedStaff?.id === staffMember.id ? 'bg-muted' : ''}`}
                      >
                        <Avatar className="h-9 w-9 mr-2">
                          <AvatarFallback>{staffMember.name.substring(0, 2).toUpperCase()}</AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="font-medium text-sm">{staffMember.name}</div>
                          <div className="text-xs text-muted-foreground">{staffMember.designation}</div>
                          <div className="text-xs text-muted-foreground">{staffMember.department}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-full text-muted-foreground">
                    No contacts found
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="md:col-span-2">
          <CardContent className="p-0">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="w-full border-b rounded-none flex justify-start px-4 pt-2">
                <TabsTrigger value="inbox" className="flex items-center">
                  <Inbox className="h-4 w-4 mr-2" />
                  Inbox
                </TabsTrigger>
                <TabsTrigger value="sent">Sent</TabsTrigger>
                <TabsTrigger value="compose">
                  <PlusCircle className="h-4 w-4 mr-2" />
                  New Message
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="inbox" className="m-0">
                <div className="grid grid-cols-1 md:grid-cols-3 h-[calc(100vh-250px)]">
                  <div className="border-r overflow-auto">
                    {isLoading ? (
                      <div className="flex items-center justify-center h-32">
                        <Loader2 className="h-6 w-6 animate-spin text-primary" />
                      </div>
                    ) : messages && messages.length > 0 ? (
                      <div>
                        {messages.map((message) => (
                          <div
                            key={message.id}
                            onClick={() => handleSelectMessage(message)}
                            className={`border-b p-3 cursor-pointer hover:bg-muted ${selectedMessage?.id === message.id ? 'bg-muted' : ''} ${!message.is_read ? 'bg-blue-50 dark:bg-blue-900/10' : ''}`}
                          >
                            <div className="flex justify-between items-start">
                              <span className="font-medium text-sm truncate">{message.sender_name}</span>
                              <span className="text-xs text-muted-foreground">
                                {message.created_at ? format(new Date(message.created_at), 'MM/dd/yy') : ''}
                              </span>
                            </div>
                            <div className="text-sm font-medium truncate">{message.subject}</div>
                            <div className="text-xs text-muted-foreground truncate">{message.content}</div>
                            <div className="flex items-center mt-1">
                              {!message.is_read && (
                                <Badge variant="secondary" className="text-xs bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300">New</Badge>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="flex items-center justify-center p-8 text-muted-foreground">
                        No messages in your inbox
                      </div>
                    )}
                  </div>
                  
                  <div className="md:col-span-2 p-4 overflow-auto">
                    {selectedMessage ? (
                      <div className="space-y-4">
                        <div className="flex justify-between items-start">
                          <h3 className="text-xl font-semibold">{selectedMessage.subject}</h3>
                          <Badge variant="outline" className={selectedMessage.is_read ? "bg-gray-100" : "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300"}>
                            {selectedMessage.is_read ? "Read" : "New"}
                          </Badge>
                        </div>
                        
                        <div className="flex items-center">
                          <Avatar className="h-9 w-9 mr-2">
                            <AvatarFallback>{selectedMessage.sender_name?.substring(0, 2).toUpperCase() || "UN"}</AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="font-medium">From: {selectedMessage.sender_name}</div>
                            <div className="text-xs text-muted-foreground">
                              {selectedMessage.created_at ? format(new Date(selectedMessage.created_at), 'MMM d, yyyy h:mm a') : ''}
                            </div>
                          </div>
                        </div>
                        
                        <div className="border-t pt-4">
                          <div className="prose dark:prose-invert max-w-none">
                            <p>{selectedMessage.content}</p>
                          </div>
                        </div>
                        
                        <div className="flex justify-end pt-4 space-x-2">
                          <Button variant="outline" onClick={() => {
                            setActiveTab("compose");
                            const sender = staff?.find(s => s.id === selectedMessage.sender_id);
                            if (sender) setSelectedStaff(sender);
                            form.setValue("subject", `Re: ${selectedMessage.subject || ""}`);
                          }}>
                            Reply
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                        <UserRound className="h-12 w-12 mb-2 opacity-20" />
                        <p>Select a message to read</p>
                      </div>
                    )}
                  </div>
                </div>
              </TabsContent>
              
              <TabsContent value="sent" className="m-0">
                <div className="grid grid-cols-1 md:grid-cols-3 h-[calc(100vh-250px)]">
                  <div className="border-r overflow-auto">
                    {isLoading ? (
                      <div className="flex items-center justify-center h-32">
                        <Loader2 className="h-6 w-6 animate-spin text-primary" />
                      </div>
                    ) : messages && messages.length > 0 ? (
                      <div>
                        {messages.map((message) => (
                          <div
                            key={message.id}
                            onClick={() => handleSelectMessage(message)}
                            className={`border-b p-3 cursor-pointer hover:bg-muted ${selectedMessage?.id === message.id ? 'bg-muted' : ''}`}
                          >
                            <div className="flex justify-between items-start">
                              <span className="font-medium text-sm">To: {message.recipient_name}</span>
                              <span className="text-xs text-muted-foreground">
                                {message.created_at ? format(new Date(message.created_at), 'MM/dd/yy') : ''}
                              </span>
                            </div>
                            <div className="text-sm font-medium truncate">{message.subject}</div>
                            <div className="text-xs text-muted-foreground truncate">{message.content}</div>
                            <div className="flex items-center mt-1">
                              {message.is_read ? (
                                <div className="flex items-center text-xs text-green-600">
                                  <CheckCheck className="h-3 w-3 mr-1" />
                                  Read
                                </div>
                              ) : (
                                <div className="flex items-center text-xs text-muted-foreground">
                                  <Clock className="h-3 w-3 mr-1" />
                                  Delivered
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="flex items-center justify-center p-8 text-muted-foreground">
                        No sent messages
                      </div>
                    )}
                  </div>
                  
                  <div className="md:col-span-2 p-4 overflow-auto">
                    {selectedMessage ? (
                      <div className="space-y-4">
                        <h3 className="text-xl font-semibold">{selectedMessage.subject}</h3>
                        
                        <div className="flex items-center">
                          <Avatar className="h-9 w-9 mr-2">
                            <AvatarFallback>{selectedMessage.recipient_name?.substring(0, 2).toUpperCase() || "UN"}</AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="font-medium">To: {selectedMessage.recipient_name}</div>
                            <div className="text-xs text-muted-foreground">
                              {selectedMessage.created_at ? format(new Date(selectedMessage.created_at), 'MMM d, yyyy h:mm a') : ''}
                            </div>
                          </div>
                        </div>
                        
                        <div className="border-t pt-4">
                          <div className="prose dark:prose-invert max-w-none">
                            <p>{selectedMessage.content}</p>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                        <UserRound className="h-12 w-12 mb-2 opacity-20" />
                        <p>Select a message to view</p>
                      </div>
                    )}
                  </div>
                </div>
              </TabsContent>
              
              <TabsContent value="compose" className="m-0 p-4">
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(handleSendMessage)} className="space-y-4">
                    <div className="flex items-center space-x-2">
                      <div className="font-medium">To:</div>
                      {selectedStaff ? (
                        <div className="flex items-center space-x-1 bg-muted rounded-md px-2 py-1">
                          <Avatar className="h-6 w-6">
                            <AvatarFallback>{selectedStaff.name.substring(0, 2).toUpperCase()}</AvatarFallback>
                          </Avatar>
                          <span>{selectedStaff.name}</span>
                          <Button 
                            type="button" 
                            variant="ghost" 
                            size="sm" 
                            className="h-5 w-5 p-0 ml-1" 
                            onClick={() => setSelectedStaff(null)}
                          >
                            &times;
                          </Button>
                        </div>
                      ) : (
                        <FormField
                          control={form.control}
                          name="recipient_id"
                          render={({ field }) => (
                            <FormItem className="flex-1">
                              <Select 
                                onValueChange={field.onChange} 
                                value={field.value || undefined}
                              >
                                <FormControl>
                                  <SelectTrigger className="flex-1">
                                    <SelectValue placeholder="Select recipient" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {filteredStaff?.map((staffMember) => (
                                    <SelectItem key={staffMember.id} value={staffMember.id}>
                                      {staffMember.name} ({staffMember.department})
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </FormItem>
                          )}
                        />
                      )}
                    </div>
                    
                    <FormField
                      control={form.control}
                      name="subject"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Subject</FormLabel>
                          <FormControl>
                            <Input placeholder="Message subject" {...field} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="content"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Message</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Write your message here..." 
                              className="min-h-[200px]" 
                              {...field} 
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    
                    <div className="flex justify-end">
                      <Button type="submit" disabled={sendMessage.isPending}>
                        <Send className="h-4 w-4 mr-2" />
                        {sendMessage.isPending ? "Sending..." : "Send Message"}
                      </Button>
                    </div>
                  </form>
                </Form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>

      {/* Create a special dialog for users who aren't staff */}
      <Dialog open={!currentStaff && !staffLoading && !authChecking}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Staff Account Required</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col items-center justify-center py-4 text-center">
            <AlertCircle className="h-12 w-12 text-amber-500 mb-4" />
            <p className="mb-4">
              You need to be logged in with a staff account to access the messaging system.
              Please log in with a staff account or contact your administrator.
            </p>
          </div>
          <DialogFooter>
            <Button asChild>
              <a href="/settings">Go to Settings</a>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
