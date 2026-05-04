import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getDashboard } from '../services/api';
import { connectSocket } from '../services/socket';
import {
  Camera, AlertTriangle, Activity, Users, Video,
  TrendingUp, ArrowUpRight, ArrowRight, Clock, Shield,
  Zap, Eye, Monitor, X, Info
} from 'lucide-react';
import { API_BASE } from '../services/api';

function StatCard({ icon: Icon, label, value, trend, color, delay }) {
  const colorMap = {
    primary: { bg: 'from-primary/20 to-primary/5', border: 'border-primary/20', icon: 'text-primary-light', glow: 'rgba(99,102,241,0.15)' },
    danger: { bg: 'from-danger/20 to-danger/5', border: 'border-danger/20', icon: 'text-danger-light', glow: 'rgba(239,68,68,0.15)' },
    accent: { bg: 'from-accent/20 to-accent/5', border: 'border-accent/20', icon: 'text-accent-light', glow: 'rgba(6,182,212,0.15)' },
    success: { bg: 'from-success/20 to-success/5', border: 'border-success/20', icon: 'text-success-light', glow: 'rgba(16,185,129,0.15)' },
    warning: { bg: 'from-warning/20 to-warning/5', border: 'border-warning/20', icon: 'text-warning-light', glow: 'rgba(245,158,11,0.15)' },
  };
  const c = colorMap[color] || colorMap.primary;

  return (
    <div className={`glass-card glass-card-hover p-5 animate-fade-in`} style={{ animationDelay: `${delay}s` }}>
      <div className="flex items-start justify-between mb-3">
        <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${c.bg} ${c.border} border flex items-center justify-center`}>
          <Icon size={20} className={c.icon} />
        </div>
        {trend && (
          <div className="flex items-center gap-1 text-success-light text-xs font-medium bg-success/10 px-2 py-1 rounded-lg">
            <TrendingUp size={12} />
            {trend}
          </div>
        )}
      </div>
      <p className="text-2xl font-bold text-text-primary mb-0.5">{value}</p>
      <p className="text-sm text-text-muted">{label}</p>
    </div>
  );
}

function RecentAlert({ alert, index }) {
  const priorityStyles = {
    high: 'badge-high',
    medium: 'badge-medium',
    low: 'badge-low',
  };
  const typeLabels = {
    fight: '⚔️ Fight', theft: '🎒 Theft', weapon: '🔫 Weapon',
    intrusion: '🚷 Intrusion', loitering: '🚶 Loitering', running: '🏃 Running',
    suspicious_movement: '👁️ Suspicious',
  };

  return (
    <div className="flex items-center gap-4 p-3 rounded-xl hover:bg-surface-3/30 transition-all duration-200 animate-fade-in"
      style={{ animationDelay: `${0.3 + index * 0.05}s` }}>
      <div className={`w-2 h-2 rounded-full flex-shrink-0 ${
        alert.priority === 'high' ? 'bg-danger pulse-dot' : alert.priority === 'medium' ? 'bg-warning' : 'bg-success'
      }`} style={alert.priority === 'high' ? { backgroundColor: '#ef4444' } : {}} />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-text-primary truncate">
          {typeLabels[alert.activityType] || alert.activityType}
        </p>
        <p className="text-xs text-text-muted truncate">{alert.cameraName} • {alert.description?.slice(0, 50)}</p>
      </div>
      <div className="text-right flex-shrink-0">
        <span className={`badge ${priorityStyles[alert.priority]}`}>
          {alert.priority?.toUpperCase()}
        </span>
        <p className="text-[10px] text-text-muted mt-1">
          {new Date(alert.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </p>
      </div>
    </div>
  );
}

function CameraCard({ camera, index, hasAlert }) {
  const camIndex = camera.id.split('-')[1].replace(/^0/, '');
  
  return (
    <div className={`glass-card p-4 animate-fade-in ${hasAlert ? 'pulse-border-danger' : ''}`} style={{ animationDelay: `${0.2 + index * 0.05}s` }}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Camera size={16} className={hasAlert ? 'text-danger-light' : 'text-text-muted'} />
          <span className={`text-sm font-medium ${hasAlert ? 'text-danger-light' : 'text-text-primary'}`}>{camera.name}</span>
        </div>
        <span className={`badge ${camera.status === 'active' ? 'badge-active' : 'badge-offline'}`}>
          {camera.status === 'active' && <span className={`w-1.5 h-1.5 rounded-full ${hasAlert ? 'bg-danger animate-ping' : 'bg-success'} mr-1.5 inline-block`} />}
          {camera.status}
        </span>
      </div>
      <div className="aspect-video rounded-lg bg-surface flex items-center justify-center mb-2 border border-border/30 overflow-hidden relative">
        {camera.status === 'active' ? (
          <div className="relative w-full h-full bg-black">
            <img 
              src={`http://localhost:8001/video_feed/cam${camIndex}`}
              alt={camera.name}
              className="w-full h-full object-cover"
            />
            <div className="absolute top-2 left-2 flex items-center gap-1 z-10 bg-black/40 px-1.5 py-0.5 rounded backdrop-blur">
              <span className={`w-1.5 h-1.5 rounded-full ${hasAlert ? 'bg-danger animate-ping' : 'bg-danger animate-pulse'}`} />
              <span className="text-[10px] text-white font-bold">LIVE</span>
            </div>
            {hasAlert && (
               <div className="absolute inset-0 bg-danger/5 flex items-center justify-center z-0 pointer-events-none">
                 <div className="w-full h-full border-2 border-danger opacity-40 animate-pulse" />
               </div>
            )}
          </div>
        ) : (
          <p className="text-xs text-text-muted">Offline</p>
        )}
      </div>
      <p className="text-xs text-text-muted">{camera.location}</p>
    </div>
  );
}

function SuspiciousPersonPopup({ detection, onClose }) {
  if (!detection) return null;
  const { suspect, face, alert } = detection;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="glass-card w-full max-w-md overflow-hidden animate-scale-in border-danger/50 border-2 shadow-[0_0_50px_rgba(239,68,68,0.3)]">
        <div className="bg-danger/20 p-4 border-b border-danger/30 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-danger flex items-center justify-center animate-pulse">
              <AlertTriangle className="text-white" size={20} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white uppercase tracking-tight">Suspicious Person Detected</h3>
              <p className="text-xs text-danger-light font-medium">Watchlist Match Found</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
            <X size={20} className="text-white" />
          </button>
        </div>
        
        <div className="p-6 space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <p className="text-[10px] uppercase font-bold text-text-muted">Live Capture</p>
              <div className="aspect-square rounded-xl overflow-hidden border border-danger/30 relative">
                <img src={`${API_BASE}${face.imageUrl}`} className="w-full h-full object-cover" alt="Capture" />
                <div className="absolute bottom-0 inset-x-0 bg-danger/80 py-1 text-center text-[10px] font-bold text-white uppercase">Detected NOW</div>
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-[10px] uppercase font-bold text-text-muted">Database Match</p>
              <div className="aspect-square rounded-xl overflow-hidden border border-border/30 relative">
                <img src={suspect.imageUrl} className="w-full h-full object-cover" alt="Suspect" />
                <div className="absolute bottom-0 inset-x-0 bg-surface-4 py-1 text-center text-[10px] font-bold text-white uppercase">Watchlist Profile</div>
              </div>
            </div>
          </div>

          <div className="space-y-3 bg-surface-2 p-4 rounded-xl border border-border/30">
            <div className="flex justify-between items-center">
              <span className="text-sm text-text-muted">Name:</span>
              <span className="text-sm font-bold text-text-primary">{suspect.name}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-text-muted">Match Confidence:</span>
              <span className="text-sm font-bold text-danger-light">{alert.metadata?.confidence || 0}%</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-text-muted">Location:</span>
              <span className="text-sm font-bold text-text-primary">{alert.cameraName}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-text-muted">Time:</span>
              <span className="text-sm font-bold text-text-primary">{new Date(alert.createdAt).toLocaleTimeString()}</span>
            </div>
          </div>

          <button onClick={onClose} className="w-full py-3 bg-danger hover:bg-danger-dark text-white font-bold rounded-xl transition-all shadow-lg flex items-center justify-center gap-2">
            <Shield size={18} /> ACKNOWLEDGE ALERT
          </button>
        </div>
      </div>
    </div>
  );
}

function AlertToast({ alert, onClose }) {
  return (
    <div className="fixed top-4 right-4 z-[90] glass-card p-4 border-danger/50 border animate-slide-in-right max-w-sm shadow-xl flex gap-4">
      <div className="w-10 h-10 rounded-xl bg-danger/20 flex items-center justify-center flex-shrink-0 text-danger-light">
        <AlertTriangle size={20} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold text-text-primary">⚠️ High Priority Detection</p>
        <p className="text-xs text-text-muted mt-1 leading-relaxed">{alert.description || 'Suspicious activity detected'}</p>
        <div className="flex items-center gap-2 mt-2">
           <span className="text-[10px] font-bold py-0.5 px-2 bg-danger/10 text-danger-light rounded-md">EMERGENCY</span>
           <span className="text-[10px] text-text-muted italic">{alert.cameraName}</span>
        </div>
      </div>
      <button onClick={onClose} className="p-1 hover:bg-surface-3 rounded-md transition-colors h-fit">
        <X size={14} className="text-text-muted" />
      </button>
    </div>
  );
}

function LiveClock() {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="flex items-center gap-3">
      <div className="text-right">
        <p className="text-sm font-mono font-semibold text-text-primary tabular-nums">
          {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
        </p>
        <p className="text-[10px] text-text-muted">
          {time.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
        </p>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [suspiciousDetection, setSuspiciousDetection] = useState(null);
  const [activeToast, setActiveToast] = useState(null);
  const [cameraAlerts, setCameraAlerts] = useState({});

  useEffect(() => {
    const socket = connectSocket();
    loadData();

    socket.on('new-alert', (alert) => {
      loadData();
      if (alert.priority === 'high') {
        setCameraAlerts(prev => ({ ...prev, [alert.cameraId]: true }));
        setActiveToast(alert);
      }
    });

    socket.on('suspicious-person-detected', (data) => {
      console.log('⚠️ Suspicious Person Detected:', data);
      setSuspiciousDetection(data);
    });

    return () => {
      socket.off('new-alert');
      socket.off('suspicious-person-detected');
    };
  }, []);

  const loadData = async () => {
    try {
      const res = await getDashboard();
      setData(res.data);
    } catch (err) {
      console.error('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 skeleton" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <div key={i} className="h-32 skeleton" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-80 skeleton" />
          <div className="h-80 skeleton" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between animate-fade-in">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Command Center</h1>
          <p className="text-sm text-text-muted mt-0.5 flex items-center gap-1.5">
            <Clock size={13} />
            {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <LiveClock />
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-success/10 border border-success/20">
            <span className="w-2 h-2 rounded-full bg-success pulse-dot" style={{ backgroundColor: '#10b981' }} />
            <span className="text-xs font-medium text-success-light">System Online</span>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard icon={Camera} label="Total Cameras" value={data?.totalCameras || 0} trend="+2" color="primary" delay={0} />
        <StatCard icon={AlertTriangle} label="Active Alerts" value={data?.activeAlerts || 0} color="danger" delay={0.05} />
        <StatCard icon={Zap} label="High Priority" value={data?.highAlerts || 0} color="warning" delay={0.1} />
        <StatCard icon={Users} label="Faces Captured" value={data?.totalFaces || 0} trend="+5" color="accent" delay={0.15} />
        <StatCard icon={Video} label="Videos Analyzed" value={data?.processedVideos || 0} color="success" delay={0.2} />
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Alerts */}
        <div className="lg:col-span-2 glass-card p-5 animate-fade-in" style={{ animationDelay: '0.15s' }}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <AlertTriangle size={18} className="text-danger-light" />
              <h2 className="text-lg font-semibold text-text-primary">Recent Alerts</h2>
            </div>
            <Link to="/alerts" className="flex items-center gap-1 text-xs text-primary-light hover:text-primary font-medium transition-colors">
              View All <ArrowRight size={14} />
            </Link>
          </div>
          <div className="space-y-1 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
            {data?.recentAlerts?.length > 0 ? (
              data.recentAlerts.map((alert, i) => <RecentAlert key={alert._id} alert={alert} index={i} />)
            ) : (
              <div className="text-center py-8 text-text-muted">
                <Shield size={32} className="mx-auto mb-2 opacity-30" />
                <p className="text-sm">No recent alerts</p>
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="glass-card p-5 animate-fade-in" style={{ animationDelay: '0.2s' }}>
          <h2 className="text-lg font-semibold text-text-primary mb-4">Quick Actions</h2>
          <div className="space-y-2">
            <Link to="/monitor" className="flex items-center gap-3 p-3 rounded-xl hover:bg-surface-3/50 transition-all duration-200 group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/20 flex items-center justify-center">
                <Monitor size={18} className="text-primary-light" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-text-primary">Live Monitor</p>
                <p className="text-xs text-text-muted">View camera feeds</p>
              </div>
              <ArrowUpRight size={16} className="text-text-muted group-hover:text-primary-light transition-colors" />
            </Link>
            <Link to="/upload" className="flex items-center gap-3 p-3 rounded-xl hover:bg-surface-3/50 transition-all duration-200 group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-accent/20 to-accent/5 border border-accent/20 flex items-center justify-center">
                <Video size={18} className="text-accent-light" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-text-primary">Upload Video</p>
                <p className="text-xs text-text-muted">Analyze footage</p>
              </div>
              <ArrowUpRight size={16} className="text-text-muted group-hover:text-accent-light transition-colors" />
            </Link>
            <Link to="/faces" className="flex items-center gap-3 p-3 rounded-xl hover:bg-surface-3/50 transition-all duration-200 group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-success/20 to-success/5 border border-success/20 flex items-center justify-center">
                <Users size={18} className="text-success-light" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-text-primary">Face Gallery</p>
                <p className="text-xs text-text-muted">View captures</p>
              </div>
              <ArrowUpRight size={16} className="text-text-muted group-hover:text-success-light transition-colors" />
            </Link>
            <Link to="/analytics" className="flex items-center gap-3 p-3 rounded-xl hover:bg-surface-3/50 transition-all duration-200 group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-warning/20 to-warning/5 border border-warning/20 flex items-center justify-center">
                <Activity size={18} className="text-warning-light" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-text-primary">Analytics</p>
                <p className="text-xs text-text-muted">View insights</p>
              </div>
              <ArrowUpRight size={16} className="text-text-muted group-hover:text-warning-light transition-colors" />
            </Link>
          </div>
        </div>
      </div>

      {/* Camera Grid */}
      <div className="animate-fade-in" style={{ animationDelay: '0.25s' }}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-text-primary flex items-center gap-2">
            <Camera size={18} className="text-primary-light" />
            Camera Overview
          </h2>
          <Link to="/monitor" className="flex items-center gap-1 text-xs text-primary-light hover:text-primary font-medium transition-colors">
            Full View <ArrowRight size={14} />
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {data?.cameras?.map((cam, i) => <CameraCard key={cam.id} camera={cam} index={i} hasAlert={cameraAlerts[cam.id]} />)}
        </div>
      </div>

      {/* Popups & Overlays */}
      <SuspiciousPersonPopup 
        detection={suspiciousDetection} 
        onClose={() => setSuspiciousDetection(null)} 
      />
      
      {activeToast && (
        <AlertToast 
          alert={activeToast} 
          onClose={() => setActiveToast(null)} 
        />
      )}
    </div>
  );
}
