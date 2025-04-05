
import { Link } from "react-router-dom";
import { Heart } from "lucide-react";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

export default function RegisterPage() {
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
            <h1 className="text-3xl font-bold">Create an account</h1>
            <p className="text-muted-foreground">
              Enter your details to create your account
            </p>
          </div>
          
          <div className="border rounded-lg p-6 space-y-6 bg-card">
            <RegisterForm />
            
            <div className="text-center text-sm">
              <p>
                Already have an account?{" "}
                <Link to="/login" className="text-primary hover:underline">
                  Login
                </Link>
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
