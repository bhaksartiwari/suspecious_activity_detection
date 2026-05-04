import { useState, useEffect } from 'react';
import { getAlerts, resolveAlert } from '../services/api';
import { connectSocket } from '../services/socket';
import { AlertTriangle, Check, Filter, Clock, MapPin, Activity, RefreshCw } from 'lucide-react';

const TYPE_LABELS = {
  fight: { label: 'Fight Detected', emoji: '⚔️', color: 'danger' },
  theft: { label: 'Theft Alert', emoji: '🎒', color: 'danger' },
  weapon: { label: 'Weapon Detected', emoji: '🔫', color: 'danger' },
  intrusion: { label: 'Intrusion', emoji: '🚷', color: 'warning' },
  loitering: { label: 'Loitering', emoji: '🚶', color: 'success' },
  running: { label: 'Running', emoji: '🏃', color: 'success' },
  suspicious_movement: { label: 'Suspicious Movement', emoji: '👁️', color: 'warning' },
  unknown: { label: 'Unknown Activity', emoji: '❓', color: 'primary' },
};

export default function Alerts() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({ priority: '', activityType: '' });
  const [total, setTotal] = useState(0);

  useEffect(() => {
    loadAlerts();
    const socket = connectSocket();
    socket.on('new-alert', (alert) => {
      setAlerts(prev => [alert, ...prev]);
      setTotal(prev => prev + 1);
    });
    socket.on('alert-resolved', (resolved) => {
      setAlerts(prev => prev.map(a => a._id === resolved._id ? resolved : a));
    });
    return () => {
      socket.off('new-alert');
      socket.off('alert-resolved');
    };
  }, []);

  useEffect(() => {
    loadAlerts();
  }, [filter]);

  const loadAlerts = async () => {
    try {
      setLoading(true);
      const params = {};
      if (filter.priority) params.priority = filter.priority;
      if (filter.activityType) params.activityType = filter.activityType;
      const res = await getAlerts(params);
      setAlerts(res.data.alerts || []);
      setTotal(res.data.total || 0);
    } catch (err) {
      console.error('Error loading alerts:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleResolve = async (id) => {
    try {
      await resolveAlert(id);
      setAlerts(prev => prev.map(a => a._id === id ? { ...a, resolved: true, resolvedAt: new Date() } : a));
    } catch (err) {
      console.error('Error resolving alert:', err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between animate-fade-in">
        <div>
          <h1 className="text-2xl font-bold text-text-primary flex items-center gap-2">
            <AlertTriangle size={24} className="text-danger-light" />
            Alert Center
          </h1>
          <p className="text-sm text-text-muted mt-0.5">{total} total alerts in the system</p>
        </div>
        <button onClick={loadAlerts} className="btn-primary flex items-center gap-2 text-xs">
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
          <select value={filter.priority} onChange={(e) => setFilter(f => ({ ...f, priority: e.target.value }))}
            className="input-field w-auto text-xs py-2 px-3">
            <option value="">All Priorities</option>
            <option value="high">🔴 High</option>
            <option value="medium">🟠 Medium</option>
            <option value="low">🟢 Low</option>
          </select>
          <select value={filter.activityType} onChange={(e) => setFilter(f => ({ ...f, activityType: e.target.value }))}
            className="input-field w-auto text-xs py-2 px-3">
            <option value="">All Types</option>
            <option value="fight">Fight</option>
            <option value="theft">Theft</option>
            <option value="weapon">Weapon</option>
            <option value="intrusion">Intrusion</option>
            <option value="loitering">Loitering</option>
            <option value="running">Running</option>
            <option value="suspicious_movement">Suspicious</option>
          </select>
          {(filter.priority || filter.activityType) && (
            <button onClick={() => setFilter({ priority: '', activityType: '' })}
              className="text-xs text-primary-light hover:text-primary font-medium">
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Alert List */}
      <div className="space-y-3">
        {loading ? (
          [...Array(5)].map((_, i) => <div key={i} className="h-24 skeleton" />)
        ) : alerts.length === 0 ? (
          <div className="glass-card p-12 text-center">
            <AlertTriangle size={40} className="mx-auto mb-3 text-text-muted/20" />
            <p className="text-text-muted">No alerts found</p>
          </div>
        ) : (
          alerts.map((alert, i) => {
            const typeInfo = TYPE_LABELS[alert.activityType] || TYPE_LABELS.unknown;
            return (
              <div key={alert._id} className={`glass-card p-4 animate-fade-in ${alert.resolved ? 'opacity-50' : ''} ${
                !alert.resolved && alert.priority === 'high' ? 'border-danger/30' : ''
              }`} style={{ animationDelay: `${i * 0.03}s` }}>
                <div className="flex items-start gap-4">
                  {/* Priority indicator */}
                  <div className={`w-1 self-stretch rounded-full flex-shrink-0 ${
                    alert.priority === 'high' ? 'bg-danger' : alert.priority === 'medium' ? 'bg-warning' : 'bg-success'
                  }`} />

                  {/* Icon */}
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 text-lg ${
                    alert.priority === 'high' ? 'bg-danger/10 border border-danger/20' :
                    alert.priority === 'medium' ? 'bg-warning/10 border border-warning/20' :
                    'bg-success/10 border border-success/20'
                  }`}>
                    {typeInfo.emoji}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="text-sm font-semibold text-text-primary">{typeInfo.label}</p>
                      <span className={`badge ${
                        alert.priority === 'high' ? 'badge-high' : alert.priority === 'medium' ? 'badge-medium' : 'badge-low'
                      }`}>{alert.priority?.toUpperCase()}</span>
                      {alert.resolved && (
                        <span className="badge bg-surface-3/50 text-text-muted border border-border/30">RESOLVED</span>
                      )}
                    </div>
                    <p className="text-xs text-text-secondary mb-2">{alert.description}</p>
                    <div className="flex items-center gap-4 text-xs text-text-muted">
                      <span className="flex items-center gap-1"><MapPin size={12} />{alert.cameraName}</span>
                      <span className="flex items-center gap-1"><Activity size={12} />{alert.confidence}% confidence</span>
                      <span className="flex items-center gap-1">
                        <Clock size={12} />
                        {new Date(alert.createdAt).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  {!alert.resolved && (
                    <button onClick={() => handleResolve(alert._id)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-success-light bg-success/10 border border-success/20 hover:bg-success/20 transition-all flex-shrink-0">
                      <Check size={14} /> Resolve
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
