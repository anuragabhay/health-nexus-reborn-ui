
import { Link } from "react-router-dom";
import { Heart } from "lucide-react";
import { LoginForm } from "@/components/auth/LoginForm";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

export default function LoginPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b p-4">
        <div className="container flex justify-between items-center">
          <div className="flex items-center space-x-2">
            <div className="rounded-md bg-hms-blue p-1">
              <Heart className="h-6 w-6 text-white" />
            </div>
            <span className="font-bold text-lg">Health Nexus</span>
          </div>
          <ThemeToggle />
        </div>
      </header>
      
      <main className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md space-y-6 animate-fade-in">
          <div className="text-center space-y-2">
            <h1 className="text-3xl font-bold">Welcome back</h1>
            <p className="text-muted-foreground">
              Enter your credentials to access your account
            </p>
          </div>
          
          <div className="border rounded-lg p-6 space-y-6 bg-card">
            <LoginForm />
            
            <div className="text-center space-y-2 text-sm">
              <p>
                Don't have an account?{" "}
                <Link to="/register" className="text-primary hover:underline">
                  Register
                </Link>
              </p>
              <p>
                <Link to="#" className="text-primary hover:underline">
                  Forgot password?
                </Link>
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
