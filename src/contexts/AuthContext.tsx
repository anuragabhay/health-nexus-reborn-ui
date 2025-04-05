
import React, { createContext, useState, useContext, useEffect, ReactNode } from "react";
import { toast } from "sonner";

type User = {
  id: string;
  name: string;
  email: string;
  role: "admin" | "doctor" | "nurse" | "receptionist" | "patient";
};

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string, role: string) => Promise<void>;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for saved user data in localStorage
    const savedUser = localStorage.getItem("healthNexusUser");
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    try {
      setLoading(true);
      // In a real app, this would be an API call
      // For demo, we'll simulate a login
      if (email && password) {
        // Simulate API response
        const mockUser = {
          id: "user-123",
          name: email.split("@")[0],
          email,
          role: email.includes("admin") ? "admin" : email.includes("doctor") ? "doctor" : "nurse",
        };
        
        setUser(mockUser as User);
        localStorage.setItem("healthNexusUser", JSON.stringify(mockUser));
        toast.success("Login successful");
      } else {
        throw new Error("Invalid credentials");
      }
    } catch (error) {
      console.error("Login error:", error);
      toast.error("Login failed. Please check your credentials");
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const register = async (name: string, email: string, password: string, role: string) => {
    try {
      setLoading(true);
      // In a real app, this would be an API call
      // For demo, we'll simulate a registration
      if (name && email && password && role) {
        // Simulate API response
        const mockUser = {
          id: `user-${Date.now()}`,
          name,
          email,
          role,
        };
        
        setUser(mockUser as User);
        localStorage.setItem("healthNexusUser", JSON.stringify(mockUser));
        toast.success("Registration successful");
      } else {
        throw new Error("Invalid registration data");
      }
    } catch (error) {
      console.error("Registration error:", error);
      toast.error("Registration failed. Please try again");
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("healthNexusUser");
    toast.success("Logged out successfully");
  };

  return (
    <AuthContext.Provider 
      value={{ 
        user, 
        loading, 
        login, 
        register, 
        logout, 
        isAuthenticated: !!user 
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
