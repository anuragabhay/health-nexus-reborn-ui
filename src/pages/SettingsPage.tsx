
import { useState, useEffect } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useForm } from "react-hook-form";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { toast } from "sonner";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Loader2 } from "lucide-react";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";

function SettingsPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("profile");
  const queryClient = useQueryClient();
  
  // Form setup for profile settings
  const profileForm = useForm({
    defaultValues: {
      name: "",
      role: "",
    },
  });
  
  // Form setup for notification settings
  const notificationsForm = useForm({
    defaultValues: {
      email_notifications: false,
      app_notifications: true,
      sms_notifications: false,
    },
  });
  
  // Form setup for appearance settings
  const appearanceForm = useForm({
    defaultValues: {
      theme: "system",
      language: "en",
    },
  });
  
  // Form setup for security settings
  const securityForm = useForm({
    defaultValues: {
      current_password: "",
      new_password: "",
      confirm_password: "",
    },
  });
  
  // Fetch user profile data
  const { data: profileData, isLoading: profileLoading } = useQuery({
    queryKey: ["user-profile", user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();
        
      if (profileError && profileError.code !== 'PGRST116') {
        throw profileError;
      }
      
      // If no profile exists, create one
      if (!profile) {
        const { data: newProfile, error: createError } = await supabase
          .from("profiles")
          .insert([{ id: user.id, first_name: "", last_name: "" }])
          .select()
          .single();
          
        if (createError) throw createError;
        return newProfile;
      }
      
      return profile;
    },
    enabled: !!user?.id,
  });
  
  // Fetch user settings
  const { data: settingsData, isLoading: settingsLoading } = useQuery({
    queryKey: ["user-settings", user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      
      const { data: settings, error: settingsError } = await supabase
        .from("settings")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();
        
      if (settingsError) {
        throw settingsError;
      }
      
      // If no settings exist, create default settings
      if (!settings) {
        const defaultSettings = {
          user_id: user.id,
          notification_preferences: {
            email: false,
            app: true,
            sms: false
          },
          theme: "system",
          language: "en"
        };
        
        const { data: newSettings, error: createError } = await supabase
          .from("settings")
          .insert([defaultSettings])
          .select()
          .single();
          
        if (createError) throw createError;
        return newSettings;
      }
      
      return settings;
    },
    enabled: !!user?.id,
  });

  // Fetch staff info if user has staff account
  const { data: staffData, isLoading: staffLoading } = useQuery({
    queryKey: ["user-staff", user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      
      const { data, error } = await supabase
        .from("staff")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();
        
      if (error && error.code !== 'PGRST116') {
        throw error;
      }
      
      return data;
    },
    enabled: !!user?.id,
  });
  
  // Update profile form when data is loaded
  useEffect(() => {
    if (profileData) {
      const fullName = [profileData.first_name, profileData.last_name]
        .filter(Boolean)
        .join(" ");
        
      profileForm.setValue("name", fullName);
      
      // If staff data is available, set role
      if (staffData) {
        profileForm.setValue("role", staffData.designation);
      }
    }
  }, [profileData, staffData, profileForm]);
  
  // Update notification settings form when data is loaded
  useEffect(() => {
    if (settingsData?.notification_preferences) {
      const prefs = settingsData.notification_preferences;
      
      notificationsForm.setValue("email_notifications", !!prefs.email);
      notificationsForm.setValue("app_notifications", !!prefs.app);
      notificationsForm.setValue("sms_notifications", !!prefs.sms);
    }
  }, [settingsData, notificationsForm]);
  
  // Update appearance form when data is loaded
  useEffect(() => {
    if (settingsData) {
      appearanceForm.setValue("theme", settingsData.theme || "system");
      appearanceForm.setValue("language", settingsData.language || "en");
    }
  }, [settingsData, appearanceForm]);
  
  // Mutation for updating profile
  const updateProfileMutation = useMutation({
    mutationFn: async (data: any) => {
      if (!user?.id) throw new Error("User not authenticated");
      
      // Split name into first and last name
      const nameParts = data.name.trim().split(" ");
      const firstName = nameParts[0] || "";
      const lastName = nameParts.slice(1).join(" ") || "";
      
      const { error } = await supabase
        .from("profiles")
        .update({
          first_name: firstName,
          last_name: lastName,
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id);
        
      if (error) throw error;
      
      return true;
    },
    onSuccess: () => {
      toast.success("Profile updated successfully");
      queryClient.invalidateQueries({ queryKey: ["user-profile", user?.id] });
    },
    onError: (error) => {
      toast.error("Failed to update profile");
      console.error("Profile update error:", error);
    },
  });

  // Mutation for updating notification preferences
  const updateNotificationsMutation = useMutation({
    mutationFn: async (data: any) => {
      if (!user?.id) throw new Error("User not authenticated");
      
      const notificationPrefs = {
        email: data.email_notifications,
        app: data.app_notifications,
        sms: data.sms_notifications,
      };
      
      const { error } = await supabase
        .from("settings")
        .update({
          notification_preferences: notificationPrefs,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", user.id);
        
      if (error) throw error;
      
      return true;
    },
    onSuccess: () => {
      toast.success("Notification preferences updated");
      queryClient.invalidateQueries({ queryKey: ["user-settings", user?.id] });
    },
    onError: (error) => {
      toast.error("Failed to update notification preferences");
      console.error("Notifications update error:", error);
    },
  });

  // Mutation for updating appearance settings
  const updateAppearanceMutation = useMutation({
    mutationFn: async (data: any) => {
      if (!user?.id) throw new Error("User not authenticated");
      
      const { error } = await supabase
        .from("settings")
        .update({
          theme: data.theme,
          language: data.language,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", user.id);
        
      if (error) throw error;
      
      return true;
    },
    onSuccess: () => {
      toast.success("Appearance settings updated");
      queryClient.invalidateQueries({ queryKey: ["user-settings", user?.id] });
    },
    onError: (error) => {
      toast.error("Failed to update appearance settings");
      console.error("Appearance update error:", error);
    },
  });

  // Mutation for updating password
  const updatePasswordMutation = useMutation({
    mutationFn: async (data: any) => {
      if (!user?.id) throw new Error("User not authenticated");
      
      if (data.new_password !== data.confirm_password) {
        throw new Error("Passwords do not match");
      }
      
      const { error } = await supabase.auth.updateUser({
        password: data.new_password
      });
      
      if (error) throw error;
      
      return true;
    },
    onSuccess: () => {
      toast.success("Password updated successfully");
      securityForm.reset();
    },
    onError: (error) => {
      toast.error(`Failed to update password: ${error.message}`);
      console.error("Password update error:", error);
    },
  });
  
  // Handle profile form submission
  const handleProfileSubmit = (data: any) => {
    updateProfileMutation.mutate(data);
  };
  
  // Handle notifications form submission
  const handleNotificationsSubmit = (data: any) => {
    updateNotificationsMutation.mutate(data);
  };
  
  // Handle appearance form submission
  const handleAppearanceSubmit = (data: any) => {
    updateAppearanceMutation.mutate(data);
  };
  
  // Handle security form submission
  const handleSecuritySubmit = (data: any) => {
    updatePasswordMutation.mutate(data);
  };
  
  const isLoading = profileLoading || settingsLoading || staffLoading;
  
  return (
    <AppLayout>
      <PageHeader
        title="Settings"
        subtitle="Customize your application preferences"
      />
      
      <div className="space-y-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="profile">Profile</TabsTrigger>
            <TabsTrigger value="notifications">Notifications</TabsTrigger>
            <TabsTrigger value="appearance">Appearance</TabsTrigger>
            <TabsTrigger value="security">Security</TabsTrigger>
          </TabsList>
          
          {/* Profile Settings */}
          <TabsContent value="profile">
            <Card>
              <CardHeader>
                <CardTitle>Profile Information</CardTitle>
                <CardDescription>Update your profile information</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {isLoading ? (
                  <div className="flex justify-center py-6">
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  </div>
                ) : (
                  <Form {...profileForm}>
                    <form onSubmit={profileForm.handleSubmit(handleProfileSubmit)} className="space-y-4">
                      <FormField
                        control={profileForm.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Name</FormLabel>
                            <FormControl>
                              <Input placeholder="Your name" {...field} />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={profileForm.control}
                        name="role"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Role</FormLabel>
                            <div className="flex items-center space-x-2">
                              {staffData ? (
                                <>
                                  <Input 
                                    value={field.value} 
                                    disabled 
                                    placeholder="Your role in the organization" 
                                  />
                                  <Badge className="ml-2 bg-green-500/10 text-green-500">
                                    Staff
                                  </Badge>
                                </>
                              ) : (
                                <>
                                  <Input 
                                    value="Patient" 
                                    disabled 
                                    placeholder="Patient" 
                                  />
                                  <Badge className="ml-2 bg-blue-500/10 text-blue-500">
                                    Patient
                                  </Badge>
                                </>
                              )}
                            </div>
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={profileForm.control}
                        name="email"
                        render={() => (
                          <FormItem>
                            <FormLabel>Email</FormLabel>
                            <FormControl>
                              <Input 
                                value={user?.email || ''} 
                                disabled 
                                placeholder="Email cannot be changed" 
                              />
                            </FormControl>
                            <FormDescription className="text-xs">
                              Email cannot be changed
                            </FormDescription>
                          </FormItem>
                        )}
                      />
                      
                      <Button 
                        type="submit" 
                        className="mt-4"
                        disabled={updateProfileMutation.isPending}
                      >
                        {updateProfileMutation.isPending ? (
                          <>
                            Updating Profile <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                          </>
                        ) : (
                          "Update Profile"
                        )}
                      </Button>
                    </form>
                  </Form>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Notification Settings */}
          <TabsContent value="notifications">
            <Card>
              <CardHeader>
                <CardTitle>Notification Preferences</CardTitle>
                <CardDescription>Configure how you receive notifications</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {isLoading ? (
                  <div className="flex justify-center py-6">
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  </div>
                ) : (
                  <Form {...notificationsForm}>
                    <form onSubmit={notificationsForm.handleSubmit(handleNotificationsSubmit)} className="space-y-4">
                      <FormField
                        control={notificationsForm.control}
                        name="email_notifications"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="text-base">
                                Email Notifications
                              </FormLabel>
                              <FormDescription>
                                Receive emails about appointments, lab results, and prescriptions
                              </FormDescription>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={notificationsForm.control}
                        name="app_notifications"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="text-base">
                                In-App Notifications
                              </FormLabel>
                              <FormDescription>
                                Receive notifications within the application
                              </FormDescription>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={notificationsForm.control}
                        name="sms_notifications"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="text-base">
                                SMS Notifications
                              </FormLabel>
                              <FormDescription>
                                Receive text messages for important updates
                              </FormDescription>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                      
                      <Button 
                        type="submit" 
                        className="mt-4"
                        disabled={updateNotificationsMutation.isPending}
                      >
                        {updateNotificationsMutation.isPending ? (
                          <>
                            Saving Preferences <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                          </>
                        ) : (
                          "Save Preferences"
                        )}
                      </Button>
                    </form>
                  </Form>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Appearance Settings */}
          <TabsContent value="appearance">
            <Card>
              <CardHeader>
                <CardTitle>Appearance</CardTitle>
                <CardDescription>Customize the look and feel of the application</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {isLoading ? (
                  <div className="flex justify-center py-6">
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  </div>
                ) : (
                  <Form {...appearanceForm}>
                    <form onSubmit={appearanceForm.handleSubmit(handleAppearanceSubmit)} className="space-y-4">
                      <FormField
                        control={appearanceForm.control}
                        name="theme"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Theme</FormLabel>
                            <div className="flex items-center gap-4">
                              <ThemeToggle />
                              <FormControl>
                                <Select
                                  onValueChange={field.onChange}
                                  defaultValue={field.value}
                                >
                                  <SelectTrigger className="w-[180px]">
                                    <SelectValue placeholder="Select a theme" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="light">Light</SelectItem>
                                    <SelectItem value="dark">Dark</SelectItem>
                                    <SelectItem value="system">System</SelectItem>
                                  </SelectContent>
                                </Select>
                              </FormControl>
                            </div>
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={appearanceForm.control}
                        name="language"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Language</FormLabel>
                            <FormControl>
                              <Select
                                onValueChange={field.onChange}
                                defaultValue={field.value}
                              >
                                <SelectTrigger className="w-[180px]">
                                  <SelectValue placeholder="Select language" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="en">English</SelectItem>
                                  <SelectItem value="es">Spanish</SelectItem>
                                  <SelectItem value="fr">French</SelectItem>
                                  <SelectItem value="de">German</SelectItem>
                                  <SelectItem value="ja">Japanese</SelectItem>
                                  <SelectItem value="zh">Chinese</SelectItem>
                                </SelectContent>
                              </Select>
                            </FormControl>
                          </FormItem>
                        )}
                      />
                      
                      <Button 
                        type="submit" 
                        className="mt-4"
                        disabled={updateAppearanceMutation.isPending}
                      >
                        {updateAppearanceMutation.isPending ? (
                          <>
                            Saving Settings <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                          </>
                        ) : (
                          "Save Settings"
                        )}
                      </Button>
                    </form>
                  </Form>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Security Settings */}
          <TabsContent value="security">
            <Card>
              <CardHeader>
                <CardTitle>Security Settings</CardTitle>
                <CardDescription>Update your password and security preferences</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {isLoading ? (
                  <div className="flex justify-center py-6">
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  </div>
                ) : (
                  <Form {...securityForm}>
                    <form onSubmit={securityForm.handleSubmit(handleSecuritySubmit)} className="space-y-4">
                      <FormField
                        control={securityForm.control}
                        name="current_password"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Current Password</FormLabel>
                            <FormControl>
                              <Input type="password" placeholder="Enter current password" {...field} />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={securityForm.control}
                        name="new_password"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>New Password</FormLabel>
                            <FormControl>
                              <Input type="password" placeholder="Enter new password" {...field} />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={securityForm.control}
                        name="confirm_password"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Confirm New Password</FormLabel>
                            <FormControl>
                              <Input type="password" placeholder="Confirm new password" {...field} />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                      
                      <Button 
                        type="submit" 
                        className="mt-4"
                        disabled={updatePasswordMutation.isPending}
                      >
                        {updatePasswordMutation.isPending ? (
                          <>
                            Updating Password <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                          </>
                        ) : (
                          "Update Password"
                        )}
                      </Button>
                    </form>
                  </Form>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}

export default SettingsPage;
