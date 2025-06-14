
import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Activity, Clock, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface UsageData {
  [domain: string]: number;
}

const UsageInsights = () => {
  const [usageData, setUsageData] = useState<UsageData>({});
  const [totalTime, setTotalTime] = useState(0);

  useEffect(() => {
    loadUsageData();
    const interval = setInterval(loadUsageData, 5000); // Update every 5 seconds
    return () => clearInterval(interval);
  }, []);

  const loadUsageData = () => {
    if (typeof window !== 'undefined' && window.chrome?.runtime?.sendMessage) {
      try {
        window.chrome.runtime.sendMessage({ action: 'getUsage' }, (response) => {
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

  const chartData = Object.entries(usageData)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 8)
    .map(([domain, time]) => ({
      domain: domain.replace('www.', ''),
      time: Math.round(time / 60000), // Convert to minutes
      percentage: Math.round((time / totalTime) * 100)
    }));

  const pieData = chartData.slice(0, 5).map((item, index) => ({
    ...item,
    fill: ['#667eea', '#764ba2', '#f093fb', '#f5576c', '#4facfe'][index]
  }));

  const topSites = Object.entries(usageData)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5);

  return (
    <Card className="w-full bg-gradient-to-br from-green-50 to-emerald-100 border-green-200">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-green-800">
          <Activity className="w-5 h-5" />
          Today's Usage Insights
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-2">
            <Clock className="w-4 h-4 text-green-600" />
            <span className="text-sm font-medium text-green-700">Total Screen Time</span>
          </div>
          <div className="text-2xl font-bold text-green-800">
            {formatTime(totalTime)}
          </div>
        </div>

        <Tabs defaultValue="chart" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-4">
            <TabsTrigger value="chart">Charts</TabsTrigger>
            <TabsTrigger value="list">Top Sites</TabsTrigger>
          </TabsList>

          <TabsContent value="chart" className="space-y-6">
            {chartData.length > 0 ? (
              <>
                <div>
                  <h4 className="text-sm font-medium text-gray-700 mb-3">Time Spent (Minutes)</h4>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis 
                        dataKey="domain" 
                        tick={{ fontSize: 10 }}
                        angle={-45}
                        textAnchor="end"
                        height={60}
                      />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Tooltip 
                        formatter={(value: number) => [`${value} min`, 'Time']}
                        labelStyle={{ color: '#374151' }}
                      />
                      <Bar dataKey="time" fill="url(#gradient)" radius={4} />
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
                  <h4 className="text-sm font-medium text-gray-700 mb-3">Usage Distribution</h4>
                  <ResponsiveContainer width="100%" height={150}>
                    <PieChart>
                      <Pie
                        data={pieData}
                        dataKey="percentage"
                        nameKey="domain"
                        cx="50%"
                        cy="50%"
                        outerRadius={60}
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
              <div className="text-center py-8 text-gray-500">
                <TrendingUp className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p>No usage data yet</p>
                <p className="text-sm">Start browsing to see your insights</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="list">
            <div className="space-y-3">
              {topSites.length > 0 ? (
                topSites.map(([domain, time], index) => (
                  <div
                    key={domain}
                    className="flex items-center justify-between p-3 bg-white rounded-lg border border-green-100 shadow-sm"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center text-white font-bold text-sm">
                        {index + 1}
                      </div>
                      <div>
                        <div className="font-medium text-gray-800">
                          {domain.replace('www.', '')}
                        </div>
                        <div className="text-sm text-gray-500">
                          {Math.round((time / totalTime) * 100)}% of total time
                        </div>
                      </div>
                    </div>
                    <div className="text-lg font-semibold text-green-600">
                      {formatTime(time)}
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <Activity className="w-12 h-12 mx-auto mb-3 opacity-30" />
                  <p>No sites visited yet</p>
                  <p className="text-sm">Your top sites will appear here</p>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};

export default UsageInsights;
