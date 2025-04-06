
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useForm } from "react-hook-form";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

type UserSettings = {
  id: string;
  user_id: string;
  notification_preferences: {
    email: boolean;
    app: boolean;
    sms: boolean;
  };
  theme: string;
  language: string;
  created_at: string | null;
  updated_at: string | null;
};

function SettingsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("profile");

  // Fetch user settings from Supabase
  const { data: settings, isLoading } = useQuery({
    queryKey: ["settings", user?.id],
    queryFn: async () => {
      if (!user) return null;

      const { data, error } = await supabase
        .from("settings")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (error) {
        // If no settings exist yet, create default settings
        if (error.code === "PGRST116") {
          const defaultSettings = {
            user_id: user.id,
            notification_preferences: {
              email: true,
              app: true,
              sms: false,
            },
            theme: "system",
            language: "en",
          };

          const { data: newSettings, error: insertError } = await supabase
            .from("settings")
            .insert(defaultSettings)
            .select()
            .single();

          if (insertError) {
            toast.error("Failed to create user settings");
            throw insertError;
          }

          return newSettings;
        }

        toast.error("Failed to fetch user settings");
        throw error;
      }

      return data as UserSettings;
    },
    enabled: !!user,
  });

  // Update user settings
  const updateSettings = useMutation({
    mutationFn: async (updatedSettings: Partial<UserSettings>) => {
      if (!user) throw new Error("User not authenticated");
      
      const { error } = await supabase
        .from("settings")
        .update(updatedSettings)
        .eq("user_id", user.id);
      
      if (error) {
        toast.error("Failed to update settings");
        throw error;
      }
      
      return true;
    },
    onSuccess: () => {
      toast.success("Settings updated successfully");
      queryClient.invalidateQueries({ queryKey: ["settings", user?.id] });
    },
    onError: (error) => {
      console.error("Error updating settings:", error);
      toast.error("Failed to update settings");
    },
  });

  // Form for profile settings
  const profileForm = useForm({
    defaultValues: {
      name: user?.name || "",
      email: user?.email || "",
    },
  });

  // Form for notification settings
  const notificationForm = useForm({
    defaultValues: {
      email: settings?.notification_preferences?.email ?? true,
      app: settings?.notification_preferences?.app ?? true,
      sms: settings?.notification_preferences?.sms ?? false,
    },
  });

  // Form for appearance settings
  const appearanceForm = useForm({
    defaultValues: {
      theme: settings?.theme || "system",
      language: settings?.language || "en",
    },
  });

  // Update form values when settings are loaded
  useEffect(() => {
    if (settings) {
      notificationForm.reset({
        email: settings.notification_preferences?.email ?? true,
        app: settings.notification_preferences?.app ?? true,
        sms: settings.notification_preferences?.sms ?? false,
      });
      
      appearanceForm.reset({
        theme: settings.theme || "system",
        language: settings.language || "en",
      });
    }
  }, [settings]);

  const onSubmitNotifications = async (values: any) => {
    await updateSettings.mutateAsync({
      notification_preferences: {
        email: values.email,
        app: values.app,
        sms: values.sms,
      },
    });
  };

  const onSubmitAppearance = async (values: any) => {
    await updateSettings.mutateAsync({
      theme: values.theme,
      language: values.language,
    });
  };

  return (
    <AppLayout>
      <PageHeader heading="Settings" text="Manage your account settings and preferences" />
      
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <div className="flex justify-between items-center mb-6">
          <TabsList>
            <TabsTrigger value="profile">Profile</TabsTrigger>
            <TabsTrigger value="notifications">Notifications</TabsTrigger>
            <TabsTrigger value="appearance">Appearance</TabsTrigger>
            <TabsTrigger value="security">Security</TabsTrigger>
          </TabsList>
        </div>
        
        <TabsContent value="profile" className="mt-0 pt-6">
          <Card>
            <CardHeader>
              <CardTitle>Profile Information</CardTitle>
              <CardDescription>
                Update your profile information
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...profileForm}>
                <form className="space-y-4">
                  <FormField
                    control={profileForm.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Name</FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={profileForm.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                          <Input {...field} disabled />
                        </FormControl>
                        <FormDescription>
                          Email cannot be changed
                        </FormDescription>
                      </FormItem>
                    )}
                  />
                  
                  <div>
                    <h3 className="text-lg font-medium mb-2">Role</h3>
                    <p className="text-muted-foreground capitalize">{user?.role || "User"}</p>
                  </div>
                </form>
              </Form>
            </CardContent>
            <CardFooter className="flex justify-end">
              <Button disabled>
                Update Profile
              </Button>
            </CardFooter>
          </Card>
        </TabsContent>
        
        <TabsContent value="notifications" className="mt-0 pt-6">
          <Card>
            <CardHeader>
              <CardTitle>Notification Settings</CardTitle>
              <CardDescription>
                Manage how you receive notifications
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div>Loading settings...</div>
              ) : (
                <Form {...notificationForm}>
                  <form onSubmit={notificationForm.handleSubmit(onSubmitNotifications)} className="space-y-6">
                    <h3 className="text-lg font-medium">Notification Channels</h3>
                    
                    <FormField
                      control={notificationForm.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base">Email Notifications</FormLabel>
                            <FormDescription>
                              Receive notifications via email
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
                      control={notificationForm.control}
                      name="app"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base">App Notifications</FormLabel>
                            <FormDescription>
                              Receive in-app notifications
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
                      control={notificationForm.control}
                      name="sms"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base">SMS Notifications</FormLabel>
                            <FormDescription>
                              Receive notifications via SMS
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
                    
                    <Separator />
                    
                    <h3 className="text-lg font-medium">Notification Types</h3>
                    <p className="text-muted-foreground mb-4">
                      Control which types of notifications you receive
                    </p>
                    
                    <div className="space-y-4">
                      <div className="flex items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <h4 className="text-base font-medium">Appointment Reminders</h4>
                          <p className="text-sm text-muted-foreground">
                            Notifications about upcoming appointments
                          </p>
                        </div>
                        <Switch checked={true} disabled />
                      </div>
                      
                      <div className="flex items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <h4 className="text-base font-medium">System Updates</h4>
                          <p className="text-sm text-muted-foreground">
                            Important system updates and announcements
                          </p>
                        </div>
                        <Switch checked={true} disabled />
                      </div>
                    </div>
                    
                    <div className="flex justify-end">
                      <Button type="submit" disabled={updateSettings.isPending}>
                        {updateSettings.isPending ? "Saving..." : "Save Changes"}
                      </Button>
                    </div>
                  </form>
                </Form>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="appearance" className="mt-0 pt-6">
          <Card>
            <CardHeader>
              <CardTitle>Appearance Settings</CardTitle>
              <CardDescription>
                Customize the look and feel of the application
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div>Loading settings...</div>
              ) : (
                <Form {...appearanceForm}>
                  <form onSubmit={appearanceForm.handleSubmit(onSubmitAppearance)} className="space-y-6">
                    <FormField
                      control={appearanceForm.control}
                      name="theme"
                      render={({ field }) => (
                        <FormItem className="space-y-3">
                          <FormLabel>Theme</FormLabel>
                          <FormControl>
                            <RadioGroup
                              onValueChange={field.onChange}
                              defaultValue={field.value}
                              className="grid grid-cols-1 md:grid-cols-3 gap-4"
                            >
                              <FormItem>
                                <FormControl>
                                  <RadioGroupItem
                                    value="light"
                                    id="theme-light"
                                    className="sr-only"
                                  />
                                </FormControl>
                                <label
                                  htmlFor="theme-light"
                                  className={`flex flex-col items-center justify-between rounded-lg border p-4 cursor-pointer hover:border-primary ${
                                    field.value === "light" ? "border-primary bg-primary/5" : ""
                                  }`}
                                >
                                  <div className="h-16 w-16 rounded-md bg-[#FFFFFF] border flex items-center justify-center mb-2">
                                    <div className="h-10 w-10 rounded-sm bg-primary/20"></div>
                                  </div>
                                  <span className="font-medium">Light</span>
                                </label>
                              </FormItem>
                              <FormItem>
                                <FormControl>
                                  <RadioGroupItem
                                    value="dark"
                                    id="theme-dark"
                                    className="sr-only"
                                  />
                                </FormControl>
                                <label
                                  htmlFor="theme-dark"
                                  className={`flex flex-col items-center justify-between rounded-lg border p-4 cursor-pointer hover:border-primary ${
                                    field.value === "dark" ? "border-primary bg-primary/5" : ""
                                  }`}
                                >
                                  <div className="h-16 w-16 rounded-md bg-[#1F2937] flex items-center justify-center mb-2">
                                    <div className="h-10 w-10 rounded-sm bg-primary/40"></div>
                                  </div>
                                  <span className="font-medium">Dark</span>
                                </label>
                              </FormItem>
                              <FormItem>
                                <FormControl>
                                  <RadioGroupItem
                                    value="system"
                                    id="theme-system"
                                    className="sr-only"
                                  />
                                </FormControl>
                                <label
                                  htmlFor="theme-system"
                                  className={`flex flex-col items-center justify-between rounded-lg border p-4 cursor-pointer hover:border-primary ${
                                    field.value === "system" ? "border-primary bg-primary/5" : ""
                                  }`}
                                >
                                  <div className="h-16 w-16 rounded-md bg-gradient-to-br from-[#FFFFFF] to-[#1F2937] flex items-center justify-center mb-2">
                                    <div className="h-10 w-10 rounded-sm bg-primary/30"></div>
                                  </div>
                                  <span className="font-medium">System</span>
                                </label>
                              </FormItem>
                            </RadioGroup>
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={appearanceForm.control}
                      name="language"
                      render={({ field }) => (
                        <FormItem className="space-y-3">
                          <FormLabel>Language</FormLabel>
                          <FormControl>
                            <RadioGroup
                              onValueChange={field.onChange}
                              defaultValue={field.value}
                              className="grid grid-cols-1 md:grid-cols-3 gap-4"
                            >
                              <FormItem>
                                <FormControl>
                                  <RadioGroupItem
                                    value="en"
                                    id="lang-en"
                                    className="sr-only"
                                  />
                                </FormControl>
                                <label
                                  htmlFor="lang-en"
                                  className={`flex items-center justify-between rounded-lg border p-4 cursor-pointer hover:border-primary ${
                                    field.value === "en" ? "border-primary bg-primary/5" : ""
                                  }`}
                                >
                                  <span className="font-medium">English</span>
                                </label>
                              </FormItem>
                              <FormItem>
                                <FormControl>
                                  <RadioGroupItem
                                    value="hi"
                                    id="lang-hi"
                                    className="sr-only"
                                  />
                                </FormControl>
                                <label
                                  htmlFor="lang-hi"
                                  className={`flex items-center justify-between rounded-lg border p-4 cursor-pointer hover:border-primary ${
                                    field.value === "hi" ? "border-primary bg-primary/5" : ""
                                  }`}
                                >
                                  <span className="font-medium">हिन्दी (Hindi)</span>
                                </label>
                              </FormItem>
                              <FormItem>
                                <FormControl>
                                  <RadioGroupItem
                                    value="es"
                                    id="lang-es"
                                    className="sr-only"
                                  />
                                </FormControl>
                                <label
                                  htmlFor="lang-es"
                                  className={`flex items-center justify-between rounded-lg border p-4 cursor-pointer hover:border-primary ${
                                    field.value === "es" ? "border-primary bg-primary/5" : ""
                                  }`}
                                >
                                  <span className="font-medium">Español (Spanish)</span>
                                </label>
                              </FormItem>
                            </RadioGroup>
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    
                    <div className="flex justify-end">
                      <Button type="submit" disabled={updateSettings.isPending}>
                        {updateSettings.isPending ? "Saving..." : "Save Changes"}
                      </Button>
                    </div>
                  </form>
                </Form>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="security" className="mt-0 pt-6">
          <Card>
            <CardHeader>
              <CardTitle>Security Settings</CardTitle>
              <CardDescription>
                Manage your account security settings
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div className="space-y-2">
                  <h3 className="text-lg font-medium">Change Password</h3>
                  <p className="text-muted-foreground">Update your account password</p>
                </div>
                
                <div className="grid gap-4">
                  <div className="space-y-1">
                    <label className="text-sm font-medium">Current Password</label>
                    <Input type="password" placeholder="••••••••" disabled />
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-medium">New Password</label>
                    <Input type="password" placeholder="••••••••" disabled />
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-medium">Confirm New Password</label>
                    <Input type="password" placeholder="••••••••" disabled />
                  </div>
                </div>
                
                <Separator />
                
                <div className="space-y-4">
                  <div className="space-y-2">
                    <h3 className="text-lg font-medium">Two-Factor Authentication</h3>
                    <p className="text-muted-foreground">
                      Add an extra layer of security to your account
                    </p>
                  </div>
                  
                  <div className="flex items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <h4 className="text-base font-medium">Enable Two-Factor Authentication</h4>
                      <p className="text-sm text-muted-foreground">
                        Protect your account with an additional verification step
                      </p>
                    </div>
                    <Switch disabled />
                  </div>
                </div>
                
                <div className="flex justify-end">
                  <Button disabled>
                    Save Changes
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </AppLayout>
  );
}

export default SettingsPage;
