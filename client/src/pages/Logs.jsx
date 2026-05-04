import { useState, useEffect } from 'react';
import { getLogs } from '../services/api';
import { ScrollText, Filter, Clock, User, AlertCircle, CheckCircle, Info, AlertTriangle, RefreshCw } from 'lucide-react';

const LEVEL_CONFIG = {
  info: { icon: Info, color: 'text-primary-light', bg: 'bg-primary/10', border: 'border-primary/20', label: 'INFO' },
  warning: { icon: AlertTriangle, color: 'text-warning-light', bg: 'bg-warning/10', border: 'border-warning/20', label: 'WARN' },
  error: { icon: AlertCircle, color: 'text-danger-light', bg: 'bg-danger/10', border: 'border-danger/20', label: 'ERROR' },
  success: { icon: CheckCircle, color: 'text-success-light', bg: 'bg-success/10', border: 'border-success/20', label: 'OK' },
};

const ACTION_LABELS = {
  user_login: 'User Login',
  user_logout: 'User Logout',
  user_register: 'User Register',
  video_upload: 'Video Upload',
  video_processed: 'Video Processed',
  video_failed: 'Video Failed',
  alert_created: 'Alert Created',
  alert_resolved: 'Alert Resolved',
  face_captured: 'Face Captured',
  ai_analysis_start: 'Analysis Start',
  ai_analysis_complete: 'Analysis Done',
  system_start: 'System Start',
  system_error: 'System Error',
  seed_complete: 'Seed Complete',
};

export default function Logs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [filter, setFilter] = useState({ level: '', action: '' });

  useEffect(() => { loadLogs(); }, [filter]);

  const loadLogs = async () => {
    try {
      setLoading(true);
      const params = {};
      if (filter.level) params.level = filter.level;
      if (filter.action) params.action = filter.action;
      const res = await getLogs(params);
      setLogs(res.data.logs || []);
      setTotal(res.data.total || 0);
    } catch (err) {
      console.error('Error loading logs:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between animate-fade-in">
        <div>
          <h1 className="text-2xl font-bold text-text-primary flex items-center gap-2">
            <ScrollText size={24} className="text-primary-light" />
            System Logs
          </h1>
          <p className="text-sm text-text-muted mt-0.5">{total} log entries recorded</p>
        </div>
        <button onClick={loadLogs} className="btn-primary flex items-center gap-2 text-xs">
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="glass-card p-4 animate-fade-in" style={{ animationDelay: '0.05s' }}>
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2 text-text-muted">
            <Filter size={16} />
            <span className="text-sm font-medium">Filters:</span>
          </div>
          <select
            value={filter.level}
            onChange={(e) => setFilter(f => ({ ...f, level: e.target.value }))}
            className="input-field w-auto text-xs py-2 px-3"
          >
            <option value="">All Levels</option>
            <option value="info">ℹ️ Info</option>
            <option value="success">✅ Success</option>
            <option value="warning">⚠️ Warning</option>
            <option value="error">❌ Error</option>
          </select>
          <select
            value={filter.action}
            onChange={(e) => setFilter(f => ({ ...f, action: e.target.value }))}
            className="input-field w-auto text-xs py-2 px-3"
          >
            <option value="">All Actions</option>
            <option value="user_login">User Login</option>
            <option value="video_upload">Video Upload</option>
            <option value="video_processed">Video Processed</option>
            <option value="alert_created">Alert Created</option>
            <option value="alert_resolved">Alert Resolved</option>
            <option value="face_captured">Face Captured</option>
            <option value="ai_analysis_complete">Analysis</option>
            <option value="system_start">System Start</option>
          </select>
          {(filter.level || filter.action) && (
            <button
              onClick={() => setFilter({ level: '', action: '' })}
              className="text-xs text-primary-light hover:text-primary font-medium"
            >
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Log List */}
      <div className="space-y-2">
        {loading ? (
          [...Array(8)].map((_, i) => <div key={i} className="h-16 skeleton" />)
        ) : logs.length === 0 ? (
          <div className="glass-card p-12 text-center">
            <ScrollText size={40} className="mx-auto mb-3 text-text-muted/20" />
            <p className="text-text-muted">No logs found</p>
          </div>
        ) : (
          logs.map((log, i) => {
            const cfg = LEVEL_CONFIG[log.level] || LEVEL_CONFIG.info;
            const LevelIcon = cfg.icon;
            return (
              <div
                key={log._id}
                className="glass-card p-4 animate-fade-in"
                style={{ animationDelay: `${i * 0.02}s` }}
              >
                <div className="flex items-start gap-3">
                  {/* Level icon */}
                  <div className={`w-9 h-9 rounded-lg ${cfg.bg} ${cfg.border} border flex items-center justify-center flex-shrink-0`}>
                    <LevelIcon size={16} className={cfg.color} />
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                      <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${cfg.bg} ${cfg.color} ${cfg.border} border`}>
                        {cfg.label}
                      </span>
                      <span className="badge bg-surface-3/50 text-text-secondary border border-border/30 text-[10px]">
                        {ACTION_LABELS[log.action] || log.action}
                      </span>
                    </div>
                    <p className="text-sm text-text-primary mt-1">{log.message}</p>
                    <div className="flex items-center gap-4 mt-1.5 text-xs text-text-muted">
                      <span className="flex items-center gap-1">
                        <User size={11} /> {log.userName || 'System'}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock size={11} /> {new Date(log.createdAt).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
