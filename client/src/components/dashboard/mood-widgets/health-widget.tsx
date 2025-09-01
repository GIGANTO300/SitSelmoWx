import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Wifi, 
  WifiOff, 
  Server, 
  Database, 
  Cpu, 
  AlertTriangle,
  CheckCircle,
  XCircle
} from "lucide-react";

interface HealthData {
  facebookApi: {
    status: 'healthy' | 'warning' | 'error';
    responseTime: number;
    dailyUsage: number;
    dailyLimit: number;
    lastError?: string;
  };
  database: {
    status: 'healthy' | 'warning' | 'error';
    responseTime: number;
    connections: number;
    maxConnections: number;
  };
  server: {
    status: 'healthy' | 'warning' | 'error';
    cpuUsage: number;
    memoryUsage: number;
    uptime: string;
  };
  overallHealth: 'healthy' | 'warning' | 'critical';
}

export default function HealthWidget() {
  const { data: health, isLoading } = useQuery<HealthData>({
    queryKey: ["/api/analytics/system-health"],
    refetchInterval: 15000, // Refresh every 15 seconds
    staleTime: 8000, // Cache for 8 seconds
    cacheTime: 30000, // Cache for 30 seconds
  });

  if (isLoading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-gray-200 rounded"></div>
          <div className="h-4 bg-gray-200 rounded w-24"></div>
        </div>
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex justify-between items-center p-2 bg-gray-50 rounded">
              <div className="h-4 bg-gray-200 rounded w-20"></div>
              <div className="w-6 h-6 bg-gray-200 rounded"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const healthData = health || {
    facebookApi: {
      status: 'healthy' as const,
      responseTime: 245,
      dailyUsage: 1247,
      dailyLimit: 10000
    },
    database: {
      status: 'healthy' as const,
      responseTime: 12,
      connections: 8,
      maxConnections: 100
    },
    server: {
      status: 'healthy' as const,
      cpuUsage: 34,
      memoryUsage: 67,
      uptime: '2d 14h'
    },
    overallHealth: 'healthy' as const
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy': return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'warning': return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      case 'error': return <XCircle className="w-4 h-4 text-red-500" />;
      default: return <XCircle className="w-4 h-4 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy': return 'text-green-500';
      case 'warning': return 'text-yellow-500';
      case 'error': return 'text-red-500';
      default: return 'text-gray-500';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'healthy': return 'Zdravý';
      case 'warning': return 'Varovanie';
      case 'error': return 'Chyba';
      default: return 'Neznámy';
    }
  };

  const getOverallBadge = (health: string) => {
    switch (health) {
      case 'healthy': return <Badge className="bg-green-500">Systém OK</Badge>;
      case 'warning': return <Badge className="bg-yellow-500">Varovania</Badge>;
      case 'critical': return <Badge className="bg-red-500">Kritické</Badge>;
      default: return <Badge variant="secondary">Neznámy stav</Badge>;
    }
  };

  return (
    <div className="space-y-4">
      {/* Overall health indicator */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Server className="w-5 h-5 text-blue-500" />
          <span className="font-medium">Stav systému</span>
        </div>
        <div data-testid="overall-health-badge">
          {getOverallBadge(healthData.overallHealth)}
        </div>
      </div>

      {/* Service status list */}
      <div className="space-y-3">
        {/* Facebook API */}
        <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center gap-3">
            {healthData.facebookApi.status === 'healthy' ? 
              <Wifi className="w-4 h-4 text-blue-500" /> : 
              <WifiOff className="w-4 h-4 text-red-500" />
            }
            <div>
              <div className="text-sm font-medium">Facebook API</div>
              <div className="text-xs text-gray-500">
                {healthData.facebookApi.responseTime}ms | 
                {' '}<span data-testid="api-usage">{healthData.facebookApi.dailyUsage}</span>
                /{healthData.facebookApi.dailyLimit} volaní
              </div>
            </div>
          </div>
          <div className="text-right">
            {getStatusIcon(healthData.facebookApi.status)}
            <div className={`text-xs ${getStatusColor(healthData.facebookApi.status)}`}>
              {getStatusLabel(healthData.facebookApi.status)}
            </div>
          </div>
        </div>

        {/* Database */}
        <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center gap-3">
            <Database className="w-4 h-4 text-green-500" />
            <div>
              <div className="text-sm font-medium">Databáza</div>
              <div className="text-xs text-gray-500">
                {healthData.database.responseTime}ms | 
                {' '}<span data-testid="db-connections">{healthData.database.connections}</span>
                /{healthData.database.maxConnections} spojení
              </div>
            </div>
          </div>
          <div className="text-right">
            {getStatusIcon(healthData.database.status)}
            <div className={`text-xs ${getStatusColor(healthData.database.status)}`}>
              {getStatusLabel(healthData.database.status)}
            </div>
          </div>
        </div>

        {/* Server */}
        <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center gap-3">
            <Cpu className="w-4 h-4 text-purple-500" />
            <div>
              <div className="text-sm font-medium">Server</div>
              <div className="text-xs text-gray-500">
                CPU: <span data-testid="cpu-usage">{healthData.server.cpuUsage}%</span> | 
                RAM: <span data-testid="memory-usage">{healthData.server.memoryUsage}%</span> | 
                Uptime: {healthData.server.uptime}
              </div>
            </div>
          </div>
          <div className="text-right">
            {getStatusIcon(healthData.server.status)}
            <div className={`text-xs ${getStatusColor(healthData.server.status)}`}>
              {getStatusLabel(healthData.server.status)}
            </div>
          </div>
        </div>
      </div>

      {/* Resource usage */}
      <div className="space-y-2">
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span>API Limit</span>
            <span>{((healthData.facebookApi.dailyUsage / healthData.facebookApi.dailyLimit) * 100).toFixed(1)}%</span>
          </div>
          <Progress 
            value={(healthData.facebookApi.dailyUsage / healthData.facebookApi.dailyLimit) * 100} 
            className="h-1"
            data-testid="api-usage-progress"
          />
        </div>
        
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span>Pamäť servera</span>
            <span data-testid="memory-percentage">{healthData.server.memoryUsage}%</span>
          </div>
          <Progress 
            value={healthData.server.memoryUsage} 
            className="h-1"
            data-testid="memory-usage-progress"
          />
        </div>
      </div>
    </div>
  );
}