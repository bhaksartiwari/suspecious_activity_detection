import { useState, useEffect } from 'react';
import { getAlertStats } from '../services/api';
import { BarChart3, TrendingUp, Clock, AlertTriangle, Activity, Camera, Zap, Shield } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';

const COLORS = ['#ef4444', '#f59e0b', '#6366f1', '#06b6d4', '#10b981', '#8b5cf6', '#f97316'];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-card p-3 text-xs border border-border/50">
      <p className="font-medium text-text-primary mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }} className="font-medium">{p.name}: {p.value}</p>
      ))}
    </div>
  );
};

function InsightCard({ icon: Icon, title, value, description, color, delay }) {
  const colorMap = {
    danger: 'text-danger-light bg-danger/10 border-danger/20',
    warning: 'text-warning-light bg-warning/10 border-warning/20',
    primary: 'text-primary-light bg-primary/10 border-primary/20',
    success: 'text-success-light bg-success/10 border-success/20',
    accent: 'text-accent-light bg-accent/10 border-accent/20',
  };
  const cls = colorMap[color] || colorMap.primary;

  return (
    <div className="glass-card p-4 animate-fade-in" style={{ animationDelay: `${delay}s` }}>
      <div className="flex items-center gap-3 mb-2">
        <div className={`w-9 h-9 rounded-lg border flex items-center justify-center ${cls}`}>
          <Icon size={16} />
        </div>
        <div>
          <p className="text-xs text-text-muted">{title}</p>
          <p className="text-lg font-bold text-text-primary">{value}</p>
        </div>
      </div>
      {description && <p className="text-[10px] text-text-muted">{description}</p>}
    </div>
  );
}

export default function Analytics() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const res = await getAlertStats();
      setStats(res.data);
    } catch (err) {
      console.error('Error loading stats:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 skeleton" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <div key={i} className="h-24 skeleton" />)}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[...Array(4)].map((_, i) => <div key={i} className="h-64 skeleton" />)}
        </div>
      </div>
    );
  }

  const dailyData = stats?.dailyTrend?.map(d => ({
    date: d._id?.slice(5) || '',
    total: d.count,
    high: d.high,
    medium: d.medium,
    low: d.low,
  })) || [];

  const typeData = stats?.byType?.map(t => ({
    name: t._id?.replace('_', ' '),
    value: t.count,
  })) || [];

  const hourlyData = stats?.hourlyPattern?.map(h => ({
    hour: `${h._id}:00`,
    alerts: h.count,
  })) || [];

  const cameraData = stats?.byCamera?.map(c => ({
    name: c._id || 'Unknown',
    total: c.count,
    high: c.highCount,
  })) || [];

  const resolutionRate = stats?.total
    ? Math.round(((stats.total - stats.unresolved) / stats.total) * 100)
    : 0;

  const peakHourLabel = stats?.peakHour
    ? `${stats.peakHour.hour}:00 – ${stats.peakHour.hour + 1}:00`
    : 'N/A';

  return (
    <div className="space-y-6">
      <div className="animate-fade-in">
        <h1 className="text-2xl font-bold text-text-primary flex items-center gap-2">
          <BarChart3 size={24} className="text-warning-light" /> Analytics
        </h1>
        <p className="text-sm text-text-muted mt-0.5">Surveillance insights, threat patterns, and system performance</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <InsightCard icon={AlertTriangle} title="Total Alerts" value={stats?.total || 0} color="primary" delay={0.05} />
        <InsightCard icon={Shield} title="Unresolved" value={stats?.unresolved || 0} color="danger" delay={0.08} />
        <InsightCard icon={Zap} title="High Priority" value={stats?.high || 0} color="warning" delay={0.11} />
        <InsightCard icon={Activity} title="Resolution Rate" value={`${resolutionRate}%`} color="success" delay={0.14}
          description={resolutionRate > 80 ? 'Excellent response rate' : 'Needs improvement'} />
        <InsightCard icon={Clock} title="Peak Hour" value={peakHourLabel}
          description={stats?.peakHour ? `${stats.peakHour.count} alerts recorded` : 'No data'}
          color="accent" delay={0.17} />
        <InsightCard icon={Camera} title="Active Cameras" value={cameraData.length || 0}
          description="Cameras with alerts" color="primary" delay={0.2} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Trend */}
        <div className="glass-card p-5 animate-fade-in" style={{ animationDelay: '0.1s' }}>
          <h3 className="text-sm font-semibold text-text-primary mb-4 flex items-center gap-2">
            <TrendingUp size={16} className="text-primary-light" /> Daily Alert Trend (7 Days)
          </h3>
          {dailyData.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={dailyData}>
                <defs>
                  <linearGradient id="gradHigh" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ef4444" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#ef4444" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradMed" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#f59e0b" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradLow" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="date" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="high" stroke="#ef4444" fill="url(#gradHigh)" name="High" />
                <Area type="monotone" dataKey="medium" stroke="#f59e0b" fill="url(#gradMed)" name="Medium" />
                <Area type="monotone" dataKey="low" stroke="#10b981" fill="url(#gradLow)" name="Low" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-60 flex items-center justify-center text-text-muted text-sm">No data available</div>
          )}
        </div>

        {/* Activity Types */}
        <div className="glass-card p-5 animate-fade-in" style={{ animationDelay: '0.15s' }}>
          <h3 className="text-sm font-semibold text-text-primary mb-4 flex items-center gap-2">
            <Activity size={16} className="text-accent-light" /> Activity Breakdown
          </h3>
          {typeData.length > 0 ? (
            <div className="flex items-center gap-4">
              <ResponsiveContainer width="50%" height={240}>
                <PieChart>
                  <Pie data={typeData} cx="50%" cy="50%" innerRadius={50} outerRadius={80}
                    dataKey="value" paddingAngle={3} strokeWidth={0}>
                    {typeData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex-1 space-y-2">
                {typeData.map((t, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-sm flex-shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                    <span className="text-xs text-text-secondary capitalize flex-1">{t.name}</span>
                    <span className="text-xs font-medium text-text-primary">{t.value}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="h-60 flex items-center justify-center text-text-muted text-sm">No data available</div>
          )}
        </div>

        {/* Camera-wise Distribution */}
        <div className="glass-card p-5 animate-fade-in" style={{ animationDelay: '0.2s' }}>
          <h3 className="text-sm font-semibold text-text-primary mb-4 flex items-center gap-2">
            <Camera size={16} className="text-success-light" /> Alerts by Camera
          </h3>
          {cameraData.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={cameraData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis type="number" stroke="#64748b" fontSize={11} />
                <YAxis dataKey="name" type="category" stroke="#64748b" fontSize={10} width={110} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="total" fill="#6366f1" radius={[0, 4, 4, 0]} name="Total" />
                <Bar dataKey="high" fill="#ef4444" radius={[0, 4, 4, 0]} name="High Priority" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-60 flex items-center justify-center text-text-muted text-sm">No data available</div>
          )}
        </div>

        {/* Hourly Pattern */}
        <div className="glass-card p-5 animate-fade-in" style={{ animationDelay: '0.25s' }}>
          <h3 className="text-sm font-semibold text-text-primary mb-4 flex items-center gap-2">
            <Clock size={16} className="text-warning-light" /> Hourly Alert Distribution
            {stats?.peakHour && (
              <span className="badge badge-medium text-[10px] ml-auto">
                Peak: {peakHourLabel}
              </span>
            )}
          </h3>
          {hourlyData.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={hourlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="hour" stroke="#64748b" fontSize={10} />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="alerts" radius={[4, 4, 0, 0]} name="Alerts">
                  {hourlyData.map((entry, i) => (
                    <Cell
                      key={i}
                      fill={stats?.peakHour && entry.hour === `${stats.peakHour.hour}:00` ? '#ef4444' : '#6366f1'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-60 flex items-center justify-center text-text-muted text-sm">No data available</div>
          )}
        </div>
      </div>
    </div>
  );
}
