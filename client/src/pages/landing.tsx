import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";

export default function Landing() {
  const handleLogin = () => {
    window.location.href = "/api/login";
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
          
          <Button 
            onClick={handleLogin}
            className="w-full bg-blue-600 hover:bg-blue-700"
            size="lg"
            data-testid="button-login"
          >
            Sign In to Continue
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}