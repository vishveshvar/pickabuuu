import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Loader2, TrendingUp, Users, Gift, Eye } from "lucide-react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell, Legend
} from "recharts";
import { getEventLabel } from "@/lib/constants";

const COLORS = ['#10b981', '#f59e0b', '#3b82f6', '#ec4899', '#8b5cf6', '#64748b', '#ef4444', '#14b8a6'];

interface AnalyticsData {
  daily_signups: { date: string; count: number }[];
  daily_wishlists: { date: string; count: number }[];
  daily_views: { date: string; count: number }[];
  top_occasions: { event_type: string; count: number }[];
  wishlist_statuses: { status: string; count: number }[];
  totals: {
    total_users: number;
    total_wishlists: number;
    total_commitments: number;
    total_items: number;
    fulfilled_items: number;
    avg_items: number;
    fulfillment_rate: number;
  };
}

export function AdminAnalyticsTab() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const res = await api.get<AnalyticsData>("/admin/analytics");
      if (res) {
        setData(res);
      }
    } catch (e) {
      console.error("Failed to load analytics", e);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 flex justify-center items-center">
        <Loader2 className="h-10 w-10 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="py-24 text-center text-muted-foreground">
        Failed to load analytics data.
      </div>
    );
  }

  // Format dates for charts
  const formatDate = (dateString: string) => {
    const d = new Date(dateString);
    return `${d.getDate()} ${d.toLocaleString('default', { month: 'short' })}`;
  };

  const signupsData = data.daily_signups.map(d => ({ ...d, date: formatDate(d.date) }));
  const wishlistsData = data.daily_wishlists.map(d => ({ ...d, date: formatDate(d.date) }));

  // Format occasions
  const occasionsData = data.top_occasions.map((d, i) => ({
    name: getEventLabel(d.event_type)?.label || d.event_type,
    value: d.count,
    color: COLORS[i % COLORS.length]
  }));

  const stats = data.totals;

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-['Inter'] font-bold text-xl">Platform Analytics</h3>
        <p className="text-xs text-muted-foreground">
          30-day trailing metrics and overall platform health.
        </p>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-card border border-border rounded-2xl p-5 flex flex-col items-center text-center shadow-sm">
          <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-3">
            <Users className="h-5 w-5" />
          </div>
          <span className="font-semibold tracking-tight text-3xl" style={{ fontFamily: '"Inter", sans-serif' }}>{stats.total_users}</span>
          <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mt-1">Total Users</span>
        </div>

        <div className="bg-card border border-border rounded-2xl p-5 flex flex-col items-center text-center shadow-sm">
          <div className="h-10 w-10 rounded-full bg-amber-500/10 flex items-center justify-center text-amber-500 mb-3">
            <Gift className="h-5 w-5" />
          </div>
          <span className="font-semibold tracking-tight text-3xl" style={{ fontFamily: '"Inter", sans-serif' }}>{stats.total_wishlists}</span>
          <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mt-1">Total Wishlists</span>
        </div>

        <div className="bg-card border border-border rounded-2xl p-5 flex flex-col items-center text-center shadow-sm">
          <div className="h-10 w-10 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-500 mb-3">
            <TrendingUp className="h-5 w-5" />
          </div>
          <span className="font-semibold tracking-tight text-3xl" style={{ fontFamily: '"Inter", sans-serif' }}>{stats.fulfillment_rate}%</span>
          <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mt-1">Fulfillment Rate</span>
        </div>

        <div className="bg-card border border-border rounded-2xl p-5 flex flex-col items-center text-center shadow-sm">
          <div className="h-10 w-10 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500 mb-3">
            <Eye className="h-5 w-5" />
          </div>
          <span className="font-semibold tracking-tight text-3xl" style={{ fontFamily: '"Inter", sans-serif' }}>{stats.total_items}</span>
          <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mt-1">Wish Items</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Signups Chart */}
        <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
          <h4 className="font-semibold mb-4 text-sm uppercase tracking-wider">New User Signups (30 Days)</h4>
          <div className="h-[300px] w-full">
            {signupsData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={signupsData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Line type="monotone" dataKey="count" stroke="hsl(var(--primary))" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-muted-foreground text-sm italic">Not enough data</div>
            )}
          </div>
        </div>

        {/* Daily Wishlists Chart */}
        <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
          <h4 className="font-semibold mb-4 text-sm uppercase tracking-wider">Wishlists Created (30 Days)</h4>
          <div className="h-[300px] w-full">
            {wishlistsData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={wishlistsData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    cursor={{ fill: 'hsl(var(--secondary))' }}
                  />
                  <Bar dataKey="count" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-muted-foreground text-sm italic">Not enough data</div>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Occasions */}
        <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
          <h4 className="font-semibold mb-4 text-sm uppercase tracking-wider">Top Occasions</h4>
          <div className="h-[300px] w-full">
            {occasionsData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={occasionsData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {occasionsData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-muted-foreground text-sm italic">Not enough data</div>
            )}
          </div>
        </div>

        {/* Detailed Stats */}
        <div className="bg-card border border-border rounded-2xl p-5 shadow-sm flex flex-col justify-center space-y-6">
          <div className="flex justify-between items-center border-b border-border pb-4">
            <span className="text-muted-foreground font-medium">Total Gift Commitments</span>
            <span className="font-semibold tracking-tight text-xl" style={{ fontFamily: '"Inter", sans-serif' }}>{stats.total_commitments}</span>
          </div>
          <div className="flex justify-between items-center border-b border-border pb-4">
            <span className="text-muted-foreground font-medium">Average Items per Wishlist</span>
            <span className="font-semibold tracking-tight text-xl" style={{ fontFamily: '"Inter", sans-serif' }}>{stats.avg_items}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground font-medium">Items Fully Funded/Received</span>
            <span className="font-semibold tracking-tight text-xl text-emerald-600" style={{ fontFamily: '"Inter", sans-serif' }}>{stats.fulfilled_items}</span>
          </div>
        </div>
      </div>

    </div>
  );
}
