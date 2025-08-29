import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useState } from "react";

export default function Landing() {
  const [devEmail, setDevEmail] = useState("");
  const [isDevLogin, setIsDevLogin] = useState(false);

  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  const handleDevLogin = async () => {
    try {
      const response = await fetch("/api/dev-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: devEmail })
      });
      
      if (response.ok) {
        window.location.reload();
      } else {
        alert("Účet nenájdený");
      }
    } catch (error) {
      alert("Chyba pri prihlásení");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl font-bold text-gray-900">
            NEXUS
          </CardTitle>
          <CardDescription className="text-lg">
            Live Commerce Platform
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="text-center">
            <p className="text-gray-600 mb-6">
              Manage your live commerce operations with Facebook integration, customer engagement, and real-time analytics.
            </p>
            
            <div className="grid grid-cols-1 gap-3 text-sm text-gray-500 mb-6">
              <div className="flex items-center justify-center gap-2">
                <span className="w-2 h-2 bg-green-400 rounded-full"></span>
                Live streams management
              </div>
              <div className="flex items-center justify-center gap-2">
                <span className="w-2 h-2 bg-blue-400 rounded-full"></span>
                Social media integration
              </div>
              <div className="flex items-center justify-center gap-2">
                <span className="w-2 h-2 bg-purple-400 rounded-full"></span>
                Customer engagement tools
              </div>
              <div className="flex items-center justify-center gap-2">
                <span className="w-2 h-2 bg-orange-400 rounded-full"></span>
                Real-time analytics
              </div>
            </div>
          </div>
          
          {!isDevLogin ? (
            <>
              <Button 
                onClick={handleLogin}
                className="w-full bg-blue-600 hover:bg-blue-700"
                size="lg"
                data-testid="button-login"
              >
                Sign In to Continue
              </Button>
              
              <div className="text-center">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setIsDevLogin(true)}
                  data-testid="button-dev-login"
                >
                  Vývojový prístup
                </Button>
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <Input
                type="email"
                placeholder="Email pre test"
                value={devEmail}
                onChange={(e) => setDevEmail(e.target.value)}
                data-testid="input-dev-email"
              />
              <div className="flex gap-2">
                <Button 
                  onClick={handleDevLogin}
                  className="flex-1"
                  disabled={!devEmail}
                  data-testid="button-dev-submit"
                >
                  Prihlásiť sa
                </Button>
                <Button 
                  variant="outline"
                  onClick={() => setIsDevLogin(false)}
                  data-testid="button-dev-cancel"
                >
                  Zrušiť
                </Button>
              </div>
              <div className="text-xs text-center text-gray-500">
                Použite: tvojadomacnost@gmail.com
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}