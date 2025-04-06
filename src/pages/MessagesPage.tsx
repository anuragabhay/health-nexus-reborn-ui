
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
import { PlusCircle, Search, Send } from "lucide-react";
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

  // Fetch all user's messages (sent and received)
  const { data: messages, isLoading: messagesLoading } = useQuery({
    queryKey: ["messages", user?.id],
    queryFn: async () => {
      if (!user) return [];

      // Fetch messages where user is either sender or recipient
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .or(`sender_id.eq.${user.id},recipient_id.eq.${user.id}`)
        .order("created_at", { ascending: false });

      if (error) {
        toast.error("Failed to fetch messages");
        throw error;
      }

      // Fetch all staff to get names
      const { data: staffData, error: staffError } = await supabase
        .from("staff")
        .select("id, name");

      if (staffError) {
        console.error("Error fetching staff:", staffError);
        return data as Message[];
      }

      // Map user names to messages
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

  // Fetch all staff for message composition
  const { data: staff } = useQuery({
    queryKey: ["staff"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("staff")
        .select("id, name, email, department, designation")
        .order("name");

      if (error) {
        toast.error("Failed to fetch staff list");
        throw error;
      }

      return data as Staff[];
    },
  });

  // Send a message mutation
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

  // Group messages by conversation
  const conversations = messages?.reduce((acc: Record<string, Message[]>, message: Message) => {
    // Create a unique key for each conversation based on the participants
    const participants = [message.sender_id, message.recipient_id].sort().join('-');
    
    if (!acc[participants]) {
      acc[participants] = [];
    }
    
    acc[participants].push(message);
    return acc;
  }, {});

  // Get unique conversation partners
  const conversationPartners = Object.entries(conversations || {}).map(([key, messages]) => {
    const otherUserId = key.split('-').find(id => id !== user?.id);
    const lastMessage = messages.sort((a, b) => 
      new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime()
    ).pop();
    
    // Find the name of the other person in the conversation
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

  // Filter conversations based on search term
  const filteredConversations = conversationPartners.filter(partner =>
    partner.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    partner.lastMessage.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Get messages for selected conversation
  const selectedMessages = selectedConversation 
    ? conversations[selectedConversation]?.sort((a, b) => 
        new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime()
      )
    : [];

  // Auto scroll to the bottom of the message list
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [selectedMessages]);

  // Handle sending a message in selected conversation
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

  // Handle composing a new message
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

  // Get initials for avatar
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .toUpperCase();
  };

  return (
    <AppLayout>
      <PageHeader heading="Messages" text="Communicate with hospital staff" />
      
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Conversations sidebar */}
        <Card className="md:col-span-4">
          <div className="p-4 border-b">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold">Conversations</h3>
              <Button onClick={() => setIsComposeOpen(true)} variant="outline" size="sm">
                <PlusCircle className="h-4 w-4 mr-1" />
                New Message
              </Button>
            </div>
            <div className="relative">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Search messages..." 
                className="pl-8"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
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
        
        {/* Message thread */}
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
      </div>

      {/* Compose message dialog */}
      <Dialog open={isComposeOpen} onOpenChange={setIsComposeOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>New Message</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="flex flex-col space-y-1.5">
              <label className="text-sm font-medium">To:</label>
              <Select value={recipientId} onValueChange={setRecipientId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select recipient" />
                </SelectTrigger>
                <SelectContent>
                  {staff?.map((person) => (
                    <SelectItem key={person.id} value={person.id}>
                      {person.name} ({person.designation})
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
