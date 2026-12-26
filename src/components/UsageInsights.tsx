import { useEffect, useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { Activity, Clock, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatDuration, truncateLabel } from '@/lib/domain';
import { getTodayUsage, type UsageMap } from '@/lib/focusGuardApi';

const CHART_COLORS = ['#667eea', '#764ba2', '#f093fb', '#f5576c', '#4facfe', '#43e97b', '#fa709a', '#fee140'];

const UsageInsights = () => {
  const [usageData, setUsageData] = useState<UsageMap>({});
  const [totalTime, setTotalTime] = useState(0);

  useEffect(() => {
    loadUsageData();
    const interval = setInterval(loadUsageData, 5000);
    return () => clearInterval(interval);
  }, []);

  const loadUsageData = async () => {
    try {
      const usage = await getTodayUsage();
      setUsageData(usage);
      const total = Object.values(usage).reduce((sum, time) => sum + time, 0);
      setTotalTime(total);
    } catch (error) {
      console.log('Failed to load usage data:', error);
      setUsageData({});
      setTotalTime(0);
    }
  };

  const chartData = useMemo(
    () =>
      Object.entries(usageData)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 8)
        .map(([domain, time], index) => ({
          domain: domain.replace(/^www\./, ''),
          shortDomain: truncateLabel(domain.replace(/^www\./, ''), 11),
          minutes: Math.max(time / 60000, time > 0 ? 0.1 : 0),
          time,
          percentage: totalTime > 0 ? Math.round((time / totalTime) * 100) : 0,
          fill: CHART_COLORS[index % CHART_COLORS.length],
        })),
    [usageData, totalTime]
  );

  const pieData = chartData.slice(0, 5);
  const topSites = Object.entries(usageData)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5);

  const chartHeight = Math.max(140, chartData.length * 28);

  return (
    <Card className="w-full overflow-hidden bg-gradient-to-br from-green-50 to-emerald-100 border-green-200">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-green-800 text-lg">
          <Activity className="w-4 h-4 shrink-0" />
          <span className="truncate">Today's Usage Insights</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="min-w-0">
        <div className="mb-4">
          <div className="flex items-center gap-2 mb-1">
            <Clock className="w-3 h-3 text-green-600 shrink-0" />
            <span className="text-xs font-medium text-green-700">Total Screen Time</span>
          </div>
          <div className="text-xl font-bold text-green-800 break-words">{formatDuration(totalTime)}</div>
        </div>

        <Tabs defaultValue="list" className="w-full min-w-0">
          <TabsList className="grid w-full grid-cols-2 mb-3">
            <TabsTrigger value="list" className="text-xs">
              Top Sites
            </TabsTrigger>
            <TabsTrigger value="chart" className="text-xs">
              Charts
            </TabsTrigger>
          </TabsList>

          <TabsContent value="list" className="min-w-0">
            <div className="space-y-2">
              {topSites.length > 0 ? (
                topSites.map(([domain, time], index) => (
                  <div
                    key={domain}
                    className="flex items-center justify-between gap-2 p-2 bg-white rounded-lg border border-green-100 shadow-sm"
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <div className="w-6 h-6 shrink-0 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center text-white font-bold text-xs">
                        {index + 1}
                      </div>
                      <div className="min-w-0">
                        <div className="font-medium text-gray-800 text-sm truncate">
                          {domain.replace(/^www\./, '')}
                        </div>
                        <div className="text-xs text-gray-500 truncate">
                          {totalTime > 0 ? Math.round((time / totalTime) * 100) : 0}% of total time
                        </div>
                      </div>
                    </div>
                    <div className="text-sm font-semibold text-green-600 shrink-0">{formatDuration(time)}</div>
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

          <TabsContent value="chart" className="space-y-4 min-w-0">
            {chartData.length > 0 ? (
              <>
                <div className="min-w-0">
                  <h4 className="text-xs font-medium text-gray-700 mb-2">Time Spent</h4>
                  <div className="w-full min-w-0" style={{ height: chartHeight }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={chartData}
                        layout="vertical"
                        margin={{ top: 4, right: 8, left: 4, bottom: 4 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                        <XAxis type="number" tick={{ fontSize: 10 }} tickFormatter={(value) => `${Math.round(value)}m`} />
                        <YAxis
                          type="category"
                          dataKey="shortDomain"
                          width={86}
                          tick={{ fontSize: 10 }}
                          interval={0}
                        />
                        <Tooltip
                          formatter={(_value: number, _name, item) => [
                            formatDuration(item?.payload?.time ?? 0),
                            'Time',
                          ]}
                          labelFormatter={(_label, payload) => payload?.[0]?.payload?.domain ?? ''}
                          labelStyle={{ color: '#374151' }}
                        />
                        <Bar dataKey="minutes" fill="#667eea" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="min-w-0">
                  <h4 className="text-xs font-medium text-gray-700 mb-2">Usage Distribution</h4>
                  <div className="w-full min-w-0 h-[150px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={pieData}
                          dataKey="percentage"
                          nameKey="domain"
                          cx="50%"
                          cy="50%"
                          innerRadius={28}
                          outerRadius={52}
                          paddingAngle={2}
                        >
                          {pieData.map((entry) => (
                            <Cell key={entry.domain} fill={entry.fill} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value: number) => [`${value}%`, 'Usage']} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="mt-2 space-y-1">
                    {pieData.map((item) => (
                      <div key={item.domain} className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: item.fill }}
                          />
                          <span className="truncate text-gray-700">{item.domain}</span>
                        </div>
                        <span className="shrink-0 font-medium text-gray-600">{item.percentage}%</span>
                      </div>
                    ))}
                  </div>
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
