import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Activity, Clock, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface UsageData {
  [domain: string]: number;
}

interface UsageResponse {
  usage: { [domain: string]: number };
}

const UsageInsights = () => {
  const [usageData, setUsageData] = useState<UsageData>({});
  const [totalTime, setTotalTime] = useState(0);

  useEffect(() => {
    loadUsageData();
    const interval = setInterval(loadUsageData, 5000);
    return () => clearInterval(interval);
  }, []);

  const loadUsageData = () => {
    if (typeof window !== 'undefined' && window.chrome?.runtime) {
      try {
        window.chrome.runtime.sendMessage({ action: 'getUsage' }, (response: UsageResponse) => {
          if (window.chrome?.runtime?.lastError) {
            console.log('Chrome runtime error:', window.chrome.runtime.lastError);
            setDemoData();
            return;
          }
          if (response && response.usage) {
            setUsageData(response.usage);
            const total = Object.values(response.usage).reduce((sum: number, time: number) => sum + time, 0);
            setTotalTime(total);
          }
        });
      } catch (error) {
        console.log('Extension API not available, using demo data');
        setDemoData();
      }
    } else {
      // Demo data for development
      setDemoData();
    }
  };

  const setDemoData = () => {
    const demoData = {
      'youtube.com': 3600000,
      'facebook.com': 2400000,
      'twitter.com': 1800000,
      'instagram.com': 1200000,
      'reddit.com': 900000
    };
    setUsageData(demoData);
    const total = Object.values(demoData).reduce((sum: number, time: number) => sum + time, 0);
    setTotalTime(total);
  };

  const formatTime = (milliseconds: number): string => {
    const hours = Math.floor(milliseconds / 3600000);
    const minutes = Math.floor((milliseconds % 3600000) / 60000);
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  const chartData = Object.entries(usageData || {})
    .sort(([, a], [, b]) => b - a)
    .slice(0, 8)
    .map(([domain, time]) => ({
      domain: domain.replace('www.', ''),
      time: Math.round(time / 60000), // Convert to minutes
      percentage: Math.round((time / totalTime) * 100)
    }));

  const pieData = (chartData || []).slice(0, 5).map((item, index) => ({
    ...item,
    fill: ['#667eea', '#764ba2', '#f093fb', '#f5576c', '#4facfe'][index]
  }));

  const topSites = Object.entries(usageData || {})
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5);

  return (
    <Card className="w-full bg-gradient-to-br from-green-50 to-emerald-100 border-green-200">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-green-800 text-lg">
          <Activity className="w-4 h-4" />
          Today's Usage Insights
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="mb-4">
          <div className="flex items-center gap-2 mb-1">
            <Clock className="w-3 h-3 text-green-600" />
            <span className="text-xs font-medium text-green-700">Total Screen Time</span>
          </div>
          <div className="text-xl font-bold text-green-800">
            {formatTime(totalTime)}
          </div>
        </div>

        <Tabs defaultValue="list" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-3">
            <TabsTrigger value="list" className="text-xs">Top Sites</TabsTrigger>
            <TabsTrigger value="chart" className="text-xs">Charts</TabsTrigger>
          </TabsList>

          <TabsContent value="list">
            <div className="space-y-2">
              {topSites.length > 0 ? (
                topSites.map(([domain, time], index) => (
                  <div
                    key={domain}
                    className="flex items-center justify-between p-2 bg-white rounded-lg border border-green-100 shadow-sm"
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center text-white font-bold text-xs">
                        {index + 1}
                      </div>
                      <div className="min-w-0">
                        <div className="font-medium text-gray-800 text-sm truncate">
                          {domain.replace('www.', '')}
                        </div>
                        <div className="text-xs text-gray-500">
                          {Math.round((time / totalTime) * 100)}% of total time
                        </div>
                      </div>
                    </div>
                    <div className="text-sm font-semibold text-green-600">
                      {formatTime(time)}
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-6 text-gray-500">
                  <Activity className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  <p className="text-sm">No sites visited yet</p>
                  <p className="text-xs">Your top sites will appear here</p>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="chart" className="space-y-4">
            {chartData && chartData.length > 0 ? (
              <>
                <div>
                  <h4 className="text-xs font-medium text-gray-700 mb-2">Time Spent (Minutes)</h4>
                  <ResponsiveContainer width="100%" height={120}>
                    <BarChart data={chartData || []}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis 
                        dataKey="domain" 
                        tick={{ fontSize: 8 }}
                        angle={-45}
                        textAnchor="end"
                        height={40}
                      />
                      <YAxis tick={{ fontSize: 8 }} />
                      <Tooltip 
                        formatter={(value: number) => [`${value} min`, 'Time']}
                        labelStyle={{ color: '#374151' }}
                      />
                      <Bar dataKey="time" fill="url(#gradient)" radius={2} />
                      <defs>
                        <linearGradient id="gradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#667eea" />
                          <stop offset="100%" stopColor="#764ba2" />
                        </linearGradient>
                      </defs>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div>
                  <h4 className="text-xs font-medium text-gray-700 mb-2">Usage Distribution</h4>
                  <ResponsiveContainer width="100%" height={100}>
                    <PieChart>
                      <Pie
                        data={pieData}
                        dataKey="percentage"
                        nameKey="domain"
                        cx="50%"
                        cy="50%"
                        outerRadius={40}
                        fill="#8884d8"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value: number) => [`${value}%`, 'Usage']} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </>
            ) : (
              <div className="text-center py-6 text-gray-500">
                <TrendingUp className="w-8 h-8 mx-auto mb-2 opacity-30" />
                <p className="text-sm">No usage data yet</p>
                <p className="text-xs">Start browsing to see your insights</p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};

export default UsageInsights;
