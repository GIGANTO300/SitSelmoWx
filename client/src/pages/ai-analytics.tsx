import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell
} from "recharts";
import { 
  TrendingUp, 
  Users, 
  ShoppingCart, 
  Star,
  Brain,
  Activity,
  Target,
  Zap,
  AlertTriangle,
  CheckCircle,
  Clock,
  Eye,
  MessageSquare,
  Heart
} from "lucide-react";

interface AnalyticsData {
  engagement: {
    totalInteractions: number;
    averageSessionTime: number;
    returnRate: number;
    conversionRate: number;
  };
  customerBehavior: {
    topProducts: Array<{ name: string; views: number; sales: number }>;
    timeSpentBySection: Array<{ section: string; time: number }>;
    deviceDistribution: Array<{ device: string; percentage: number }>;
  };
  performance: {
    loadTimes: Array<{ page: string; time: number }>;
    errorRate: number;
    uptime: number;
  };
  aiInsights: {
    predictedTrends: Array<{ trend: string; confidence: number; impact: string }>;
    recommendations: Array<{ action: string; priority: 'high' | 'medium' | 'low'; expectedImpact: string }>;
  };
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

export default function AiAnalyticsPage() {
  const { data: analytics, isLoading } = useQuery<AnalyticsData>({
    queryKey: ["/api/analytics/advanced"],
  });

  const { data: systemHealth } = useQuery({
    queryKey: ["/api/analytics/system-health"],
  });

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <Activity className="h-12 w-12 mx-auto mb-4 animate-pulse" />
            <p>Načítavam AI analytics...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Brain className="h-8 w-8 text-purple-600" />
            Advanced AI Analytics
          </h1>
          <p className="text-muted-foreground">
            ML-powered insights a pokročilé analýzy výkonnosti
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="px-3 py-1">
            <Zap className="h-4 w-4 mr-1" />
            Real-time Data
          </Badge>
          <Button size="sm" variant="outline">
            <Eye className="h-4 w-4 mr-1" />
            Export Report
          </Button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Interactions</p>
                <p className="text-2xl font-bold">{analytics?.engagement.totalInteractions || 0}</p>
                <p className="text-xs text-green-600 flex items-center gap-1 mt-1">
                  <TrendingUp className="h-3 w-3" />
                  +12.5% vs last month
                </p>
              </div>
              <Users className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Conversion Rate</p>
                <p className="text-2xl font-bold">{analytics?.engagement.conversionRate || 0}%</p>
                <p className="text-xs text-green-600 flex items-center gap-1 mt-1">
                  <TrendingUp className="h-3 w-3" />
                  +2.1% vs last week
                </p>
              </div>
              <Target className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Avg Session Time</p>
                <p className="text-2xl font-bold">{analytics?.engagement.averageSessionTime || 0}m</p>
                <p className="text-xs text-blue-600 flex items-center gap-1 mt-1">
                  <Clock className="h-3 w-3" />
                  +8.3% engagement
                </p>
              </div>
              <Clock className="h-8 w-8 text-orange-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Return Rate</p>
                <p className="text-2xl font-bold">{analytics?.engagement.returnRate || 0}%</p>
                <p className="text-xs text-purple-600 flex items-center gap-1 mt-1">
                  <Heart className="h-3 w-3" />
                  High loyalty
                </p>
              </div>
              <Star className="h-8 w-8 text-yellow-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Products Performance */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShoppingCart className="h-5 w-5" />
              Top Products Performance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={analytics?.customerBehavior.topProducts || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="views" fill="#8884d8" name="Views" />
                <Bar dataKey="sales" fill="#82ca9d" name="Sales" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* User Engagement by Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Time Spent by Section
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={analytics?.customerBehavior.timeSpentBySection || []}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ section, time }) => `${section}: ${time}m`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="time"
                >
                  {(analytics?.customerBehavior.timeSpentBySection || []).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* AI Insights and Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-purple-600" />
              AI Predicted Trends
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {analytics?.aiInsights.predictedTrends.length === 0 ? (
              <div className="text-center py-4 text-muted-foreground">
                <Brain className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>Ai analyzuje data pre predpovede...</p>
              </div>
            ) : (
              analytics?.aiInsights.predictedTrends.map((trend, index) => (
                <div key={index} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium">{trend.trend}</h4>
                    <Badge variant="secondary">
                      {trend.confidence}% confidence
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{trend.impact}</p>
                  <div className="mt-2">
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className={`h-2 rounded-full ${
                          trend.confidence > 80 ? 'bg-green-600' : 
                          trend.confidence > 60 ? 'bg-yellow-600' : 'bg-red-600'
                        }`}
                        style={{ width: `${trend.confidence}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5 text-green-600" />
              AI Recommendations
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {analytics?.aiInsights.recommendations.length === 0 ? (
              <div className="text-center py-4 text-muted-foreground">
                <Target className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>AI generuje odporúčania...</p>
              </div>
            ) : (
              analytics?.aiInsights.recommendations.map((rec, index) => (
                <div key={index} className="border rounded-lg p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-start gap-2">
                      {rec.priority === 'high' && <AlertTriangle className="h-4 w-4 text-red-600 mt-0.5" />}
                      {rec.priority === 'medium' && <Clock className="h-4 w-4 text-orange-600 mt-0.5" />}
                      {rec.priority === 'low' && <CheckCircle className="h-4 w-4 text-green-600 mt-0.5" />}
                      <div>
                        <h4 className="font-medium">{rec.action}</h4>
                        <p className="text-sm text-muted-foreground">{rec.expectedImpact}</p>
                      </div>
                    </div>
                    <Badge variant={
                      rec.priority === 'high' ? 'destructive' : 
                      rec.priority === 'medium' ? 'default' : 'secondary'
                    }>
                      {rec.priority}
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* System Performance */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            System Performance & Health
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Page Load Times */}
            <div>
              <h4 className="font-medium mb-3">Page Load Times</h4>
              <div className="space-y-2">
                {analytics?.performance.loadTimes.map((page, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <span className="text-sm">{page.page}</span>
                    <Badge variant={page.time < 2 ? 'default' : page.time < 4 ? 'secondary' : 'destructive'}>
                      {page.time}s
                    </Badge>
                  </div>
                ))}
              </div>
            </div>

            {/* Error Rate */}
            <div>
              <h4 className="font-medium mb-3">System Health</h4>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm">Error Rate</span>
                  <Badge variant={analytics?.performance.errorRate < 1 ? 'default' : 'destructive'}>
                    {analytics?.performance.errorRate}%
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Uptime</span>
                  <Badge variant="default">
                    {analytics?.performance.uptime}%
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Facebook API</span>
                  <Badge variant={systemHealth?.facebookApi?.status === 'healthy' ? 'default' : 'destructive'}>
                    {systemHealth?.facebookApi?.status || 'unknown'}
                  </Badge>
                </div>
              </div>
            </div>

            {/* Device Distribution */}
            <div>
              <h4 className="font-medium mb-3">Device Distribution</h4>
              <div className="space-y-2">
                {analytics?.customerBehavior.deviceDistribution.map((device, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <span className="text-sm capitalize">{device.device}</span>
                    <div className="flex items-center gap-2">
                      <div className="w-16 bg-gray-200 rounded-full h-2">
                        <div 
                          className="h-2 rounded-full bg-blue-600"
                          style={{ width: `${device.percentage}%` }}
                        />
                      </div>
                      <span className="text-sm font-medium">{device.percentage}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Real-time Activity Feed */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Real-time Activity Feed
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 max-h-48 overflow-y-auto">
            <div className="flex items-center gap-3 text-sm">
              <div className="w-2 h-2 bg-green-600 rounded-full"></div>
              <span className="text-muted-foreground">
                {new Date().toLocaleTimeString()} - New customer registered from Slovakia
              </span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
              <span className="text-muted-foreground">
                {new Date().toLocaleTimeString()} - Product "Summer Sale T-shirt" viewed 15 times in last hour
              </span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <div className="w-2 h-2 bg-yellow-600 rounded-full"></div>
              <span className="text-muted-foreground">
                {new Date().toLocaleTimeString()} - AI detected potential customer interest in loyalty program
              </span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <div className="w-2 h-2 bg-purple-600 rounded-full"></div>
              <span className="text-muted-foreground">
                {new Date().toLocaleTimeString()} - Smart inventory alert: "Trendy Backpack" stock below threshold
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}