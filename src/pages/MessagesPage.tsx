import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { format } from "date-fns";
import { PlusCircle, Search, Send, Filter } from "lucide-react";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle 
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Table, TableHeader, TableHead, TableRow, TableBody, TableCell } from "@/components/ui/table";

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

type Staff = {
  id: string;
  name: string;
  email: string;
  department: string;
  designation: string;
};

function MessagesPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [isComposeOpen, setIsComposeOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [recipientId, setRecipientId] = useState<string>("");
  const [subject, setSubject] = useState<string>("");
  const [messageContent, setMessageContent] = useState<string>("");
  const [departmentFilter, setDepartmentFilter] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>("inbox");

  const { data: userStaff } = useQuery({
    queryKey: ["user-staff", user?.id],
    queryFn: async () => {
      if (!user) return null;

      const { data, error } = await supabase
        .from("staff")
        .select("id, department, designation")
        .eq("user_id", user.id)
        .single();

      if (error) {
        console.error("Error fetching user staff data:", error);
        return null;
      }

      return data as { id: string, department: string, designation: string };
    },
    enabled: !!user,
  });

  const { data: messages, isLoading: messagesLoading } = useQuery({
    queryKey: ["messages", user?.id],
    queryFn: async () => {
      if (!user) return [];

      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .or(`sender_id.eq.${user.id},recipient_id.eq.${user.id}`)
        .order("created_at", { ascending: false });

      if (error) {
        toast.error("Failed to fetch messages");
        throw error;
      }

      const { data: staffData, error: staffError } = await supabase
        .from("staff")
        .select("id, name, department");

      if (staffError) {
        console.error("Error fetching staff:", staffError);
        return data as Message[];
      }

      return data.map((message: Message) => {
        const sender = staffData.find((s) => s.id === message.sender_id);
        const recipient = staffData.find((s) => s.id === message.recipient_id);
        
        return {
          ...message,
          sender_name: sender ? sender.name : (message.sender_id === user.id ? user.name : "Unknown Sender"),
          recipient_name: recipient ? recipient.name : (message.recipient_id === user.id ? user.name : "Unknown Recipient"),
        };
      }) as Message[];
    },
    enabled: !!user,
  });

  const { data: departments } = useQuery({
    queryKey: ["departments"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("staff")
        .select("department")
        .not("department", "is", null);

      if (error) {
        toast.error("Failed to fetch departments");
        throw error;
      }

      // Get unique departments
      const uniqueDepartments = [...new Set(data.map(item => item.department))];
      return uniqueDepartments;
    },
  });

  const { data: staff } = useQuery({
    queryKey: ["staff", departmentFilter],
    queryFn: async () => {
      let query = supabase
        .from("staff")
        .select("id, name, email, department, designation")
        .order("name");
      
      if (departmentFilter) {
        query = query.eq("department", departmentFilter);
      }

      const { data, error } = await query;

      if (error) {
        toast.error("Failed to fetch staff list");
        throw error;
      }

      return data as Staff[];
    },
  });

  const sendMessage = useMutation({
    mutationFn: async (messageData: { recipient_id: string; subject: string; content: string }) => {
      if (!user) throw new Error("User not authenticated");
      
      const { error } = await supabase
        .from("messages")
        .insert([{
          sender_id: user.id,
          recipient_id: messageData.recipient_id,
          subject: messageData.subject,
          content: messageData.content,
          is_read: false,
        }]);
      
      if (error) {
        toast.error("Failed to send message");
        throw error;
      }
      
      return true;
    },
    onSuccess: () => {
      toast.success("Message sent successfully");
      setIsComposeOpen(false);
      setRecipientId("");
      setSubject("");
      setMessageContent("");
      queryClient.invalidateQueries({ queryKey: ["messages", user?.id] });
    },
    onError: (error) => {
      console.error("Error sending message:", error);
      toast.error("Failed to send message");
    },
  });

  const markAsRead = useMutation({
    mutationFn: async (messageId: string) => {
      const { error } = await supabase
        .from("messages")
        .update({ is_read: true })
        .eq("id", messageId);
      
      if (error) {
        console.error("Error marking message as read:", error);
        return false;
      }
      
      return true;
    },
  });

  const conversations = messages?.reduce((acc: Record<string, Message[]>, message: Message) => {
    const participants = [message.sender_id, message.recipient_id].sort().join('-');
    
    if (!acc[participants]) {
      acc[participants] = [];
    }
    
    acc[participants].push(message);
    return acc;
  }, {});

  const conversationPartners = Object.entries(conversations || {}).map(([key, messages]) => {
    const otherUserId = key.split('-').find(id => id !== user?.id);
    const lastMessage = messages.sort((a, b) => 
      new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime()
    ).pop();
    
    const otherUserName = lastMessage?.sender_id === user?.id 
      ? lastMessage?.recipient_name 
      : lastMessage?.sender_name;

    return {
      id: key,
      partnerId: otherUserId,
      name: otherUserName || "Unknown User",
      lastMessage: lastMessage?.content || "",
      timestamp: lastMessage?.created_at || "",
      unread: messages.some(m => m.recipient_id === user?.id && !m.is_read),
    };
  });

  const inboxMessages = messages?.filter(m => m.recipient_id === user?.id);
  const sentMessages = messages?.filter(m => m.sender_id === user?.id);

  const filteredConversations = conversationPartners.filter(partner =>
    partner.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    partner.lastMessage.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const selectedMessages = selectedConversation 
    ? conversations[selectedConversation]?.sort((a, b) => 
        new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime()
      )
    : [];
  
  useEffect(() => {
    if (selectedMessages?.length > 0) {
      selectedMessages.forEach(msg => {
        if (msg.recipient_id === user?.id && !msg.is_read) {
          markAsRead.mutate(msg.id);
        }
      });
    }
  }, [selectedMessages, user?.id]);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [selectedMessages]);

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedConversation) return;
    
    try {
      const partnerId = selectedConversation
        .split('-')
        .find(id => id !== user?.id);
        
      if (!partnerId) return;
      
      await sendMessage.mutateAsync({
        recipient_id: partnerId,
        subject: "Chat message",
        content: newMessage,
      });
      
      setNewMessage("");
    } catch (error) {
      console.error("Error sending message:", error);
    }
  };

  const handleComposeMessage = async () => {
    if (!recipientId || !messageContent.trim()) {
      toast.error("Please select a recipient and enter a message");
      return;
    }
    
    try {
      await sendMessage.mutateAsync({
        recipient_id: recipientId,
        subject: subject || "No subject",
        content: messageContent,
      });
    } catch (error) {
      console.error("Error sending composed message:", error);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .toUpperCase();
  };

  return (
    <AppLayout>
      <PageHeader title="Messages" subtitle="Communicate with hospital staff" />
      
      <Tabs 
        value={activeTab} 
        onValueChange={setActiveTab} 
        className="space-y-6"
      >
        <TabsList className="mb-4">
          <TabsTrigger value="inbox">Inbox</TabsTrigger>
          <TabsTrigger value="sent">Sent</TabsTrigger>
          <TabsTrigger value="chat">Chat</TabsTrigger>
        </TabsList>
        
        <TabsContent value="inbox" className="space-y-6">
          <div className="flex justify-end">
            <Button onClick={() => setIsComposeOpen(true)}>
              <PlusCircle className="mr-2 h-4 w-4" />
              New Message
            </Button>
          </div>
          
          <Card>
            {messagesLoading ? (
              <div className="p-8 text-center">Loading messages...</div>
            ) : inboxMessages && inboxMessages.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Status</TableHead>
                    <TableHead>From</TableHead>
                    <TableHead>Subject</TableHead>
                    <TableHead>Message</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {inboxMessages.map((message) => (
                    <TableRow 
                      key={message.id} 
                      className={!message.is_read ? "font-medium bg-primary/5" : ""}
                      onClick={() => {
                        setSelectedConversation([message.sender_id, message.recipient_id].sort().join('-'));
                        setActiveTab("chat");
                        if (!message.is_read) {
                          markAsRead.mutate(message.id);
                        }
                      }}
                    >
                      <TableCell>
                        {!message.is_read && (
                          <div className="h-2 w-2 rounded-full bg-blue-500" />
                        )}
                      </TableCell>
                      <TableCell>{message.sender_name}</TableCell>
                      <TableCell>{message.subject || "No subject"}</TableCell>
                      <TableCell className="max-w-[400px] truncate">{message.content}</TableCell>
                      <TableCell>
                        {message.created_at && format(new Date(message.created_at), "MMM d, yyyy HH:mm")}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="p-8 text-center text-muted-foreground">
                No messages in your inbox
              </div>
            )}
          </Card>
        </TabsContent>
        
        <TabsContent value="sent" className="space-y-6">
          <div className="flex justify-end">
            <Button onClick={() => setIsComposeOpen(true)}>
              <PlusCircle className="mr-2 h-4 w-4" />
              New Message
            </Button>
          </div>
          
          <Card>
            {messagesLoading ? (
              <div className="p-8 text-center">Loading messages...</div>
            ) : sentMessages && sentMessages.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>To</TableHead>
                    <TableHead>Subject</TableHead>
                    <TableHead>Message</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sentMessages.map((message) => (
                    <TableRow 
                      key={message.id}
                      onClick={() => {
                        setSelectedConversation([message.sender_id, message.recipient_id].sort().join('-'));
                        setActiveTab("chat");
                      }}
                    >
                      <TableCell>{message.recipient_name}</TableCell>
                      <TableCell>{message.subject || "No subject"}</TableCell>
                      <TableCell className="max-w-[400px] truncate">{message.content}</TableCell>
                      <TableCell>
                        {message.created_at && format(new Date(message.created_at), "MMM d, yyyy HH:mm")}
                      </TableCell>
                      <TableCell>
                        {message.is_read ? (
                          <Badge variant="outline" className="bg-green-100 text-green-800">Read</Badge>
                        ) : (
                          <Badge variant="outline" className="bg-yellow-100 text-yellow-800">Unread</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="p-8 text-center text-muted-foreground">
                No sent messages
              </div>
            )}
          </Card>
        </TabsContent>
        
        <TabsContent value="chat" className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <Card className="md:col-span-4">
            <div className="p-4 border-b">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold">Conversations</h3>
                <Button onClick={() => setIsComposeOpen(true)} variant="outline" size="sm">
                  <PlusCircle className="h-4 w-4 mr-1" />
                  New Message
                </Button>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input 
                    placeholder="Search messages..." 
                    className="pl-8"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="icon" className="h-10 w-10">
                      <Filter className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => setSearchTerm("")}>
                      Clear filters
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
            
            <div className="h-[calc(100vh-320px)] overflow-y-auto">
              {messagesLoading ? (
                <div className="p-4 text-center text-muted-foreground">Loading conversations...</div>
              ) : filteredConversations.length > 0 ? (
                filteredConversations.map((conversation) => (
                  <div 
                    key={conversation.id}
                    className={`p-3 border-b cursor-pointer hover:bg-secondary/20 ${
                      selectedConversation === conversation.id ? 'bg-secondary/30' : ''
                    } ${conversation.unread ? 'bg-primary/5' : ''}`}
                    onClick={() => setSelectedConversation(conversation.id)}
                  >
                    <div className="flex items-center gap-3">
                      <Avatar className="h-9 w-9">
                        <AvatarFallback>
                          {getInitials(conversation.name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <h4 className="font-medium text-sm truncate">{conversation.name}</h4>
                          <span className="text-xs text-muted-foreground whitespace-nowrap">
                            {conversation.timestamp 
                              ? format(new Date(conversation.timestamp), 'dd/MM/yy')
                              : ''}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground truncate">
                          {conversation.lastMessage}
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-4 text-center text-muted-foreground">
                  {searchTerm ? "No conversations found matching your search" : "No conversations yet"}
                </div>
              )}
            </div>
          </Card>
          
          <Card className="md:col-span-8 flex flex-col">
            {selectedConversation ? (
              <>
                <div className="p-4 border-b">
                  <h3 className="font-semibold">
                    {conversationPartners.find(c => c.id === selectedConversation)?.name}
                  </h3>
                </div>
                
                <CardContent className="flex-1 p-0">
                  <div className="h-[calc(100vh-400px)] overflow-y-auto p-4">
                    {selectedMessages?.map((message) => (
                      <div 
                        key={message.id} 
                        className={`mb-4 max-w-[80%] ${
                          message.sender_id === user?.id 
                            ? 'ml-auto' 
                            : ''
                        }`}
                      >
                        <div className={`rounded-lg p-3 ${
                          message.sender_id === user?.id 
                            ? 'bg-primary text-primary-foreground' 
                            : 'bg-secondary text-secondary-foreground'
                        }`}>
                          <p>{message.content}</p>
                        </div>
                        <div className={`text-xs text-muted-foreground mt-1 ${
                          message.sender_id === user?.id 
                            ? 'text-right' 
                            : ''
                        }`}>
                          {message.created_at 
                            ? format(new Date(message.created_at), 'dd/MM/yy HH:mm')
                            : ''}
                        </div>
                      </div>
                    ))}
                    <div ref={messagesEndRef} />
                  </div>
                </CardContent>
                
                <div className="p-3 border-t mt-auto">
                  <div className="flex items-center gap-2">
                    <Input
                      placeholder="Type a message..."
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSendMessage();
                        }
                      }}
                    />
                    <Button 
                      onClick={handleSendMessage} 
                      size="icon"
                      disabled={!newMessage.trim() || sendMessage.isPending}
                    >
                      <Send className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </>
            ) : (
              <div className="h-full flex items-center justify-center text-muted-foreground p-6 text-center">
                <div>
                  <h3 className="text-lg font-medium mb-2">Select a conversation</h3>
                  <p className="mb-4">Choose a conversation from the sidebar or start a new one</p>
                  <Button onClick={() => setIsComposeOpen(true)}>
                    <PlusCircle className="mr-2 h-4 w-4" />
                    New Message
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={isComposeOpen} onOpenChange={setIsComposeOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>New Message</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="flex flex-col space-y-1.5">
              <label className="text-sm font-medium">Department Filter:</label>
              <Select value={departmentFilter || ""} onValueChange={val => setDepartmentFilter(val || null)}>
                <SelectTrigger>
                  <SelectValue placeholder="All departments" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All departments</SelectItem>
                  {departments?.map((dept) => (
                    <SelectItem key={dept} value={dept}>
                      {dept}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="flex flex-col space-y-1.5">
              <label className="text-sm font-medium">To:</label>
              <Select value={recipientId} onValueChange={setRecipientId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select recipient" />
                </SelectTrigger>
                <SelectContent>
                  {staff?.map((person) => (
                    <SelectItem key={person.id} value={person.id}>
                      {person.name} ({person.department} - {person.designation})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="flex flex-col space-y-1.5">
              <label className="text-sm font-medium">Subject:</label>
              <Input 
                placeholder="Enter subject" 
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
            </div>
            
            <div className="flex flex-col space-y-1.5">
              <label className="text-sm font-medium">Message:</label>
              <Textarea 
                placeholder="Type your message here..." 
                value={messageContent}
                onChange={(e) => setMessageContent(e.target.value)}
                className="min-h-[150px]"
              />
            </div>
          </div>
          
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setIsComposeOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleComposeMessage}
              disabled={!recipientId || !messageContent.trim() || sendMessage.isPending}
            >
              Send Message
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}

export default MessagesPage;
