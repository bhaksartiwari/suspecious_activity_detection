import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSidebar } from '../context/SidebarContext';
import {
  LayoutDashboard, Monitor, AlertTriangle, Upload,
  Users, BarChart3, LogOut, Shield, ChevronLeft, ChevronRight, ScrollText
} from 'lucide-react';

const navItems = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/monitor', label: 'Live Monitoring', icon: Monitor },
  { path: '/alerts', label: 'Alerts', icon: AlertTriangle },
  { path: '/upload', label: 'Video Upload', icon: Upload },
  { path: '/faces', label: 'Face Captures', icon: Users },
  { path: '/analytics', label: 'Analytics', icon: BarChart3 },
  { path: '/logs', label: 'System Logs', icon: ScrollText },
];

export default function Sidebar() {
  const { collapsed, toggle } = useSidebar();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside
      className={`fixed top-0 left-0 h-screen z-50 flex flex-col transition-all duration-300 ease-in-out ${
        collapsed ? 'w-[72px]' : 'w-[260px]'
      }`}
      style={{
        background: 'linear-gradient(180deg, #0f172a 0%, #0c1222 100%)',
        borderRight: '1px solid rgba(51, 65, 85, 0.5)',
      }}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-border/50">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center flex-shrink-0">
          <Shield size={20} className="text-white" />
        </div>
        {!collapsed && (
          <div className="animate-fade-in">
            <h1 className="text-lg font-bold gradient-text tracking-tight">SURKSHA</h1>
            <p className="text-[10px] text-text-muted uppercase tracking-widest">AI Surveillance</p>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        {navItems.map(({ path, label, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end={path === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group ${
                isActive
                  ? 'bg-primary/15 text-primary-light border border-primary/20'
                  : 'text-text-secondary hover:bg-surface-3/50 hover:text-text-primary'
              }`
            }
          >
            <Icon size={19} className="flex-shrink-0" />
            {!collapsed && <span>{label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* User + Collapse */}
      <div className="border-t border-border/50 p-3 space-y-2">
        {!collapsed && user && (
          <div className="flex items-center gap-3 px-3 py-2 rounded-xl bg-surface-2/50">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
              {user.name?.charAt(0)?.toUpperCase() || 'A'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-text-primary truncate">{user.name || 'Admin'}</p>
              <p className="text-[11px] text-text-muted truncate">{user.email || ''}</p>
            </div>
          </div>
        )}

        <button
          onClick={handleLogout}
          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium text-danger-light hover:bg-danger/10 transition-all duration-200"
        >
          <LogOut size={19} />
          {!collapsed && <span>Logout</span>}
        </button>

        <button
          onClick={toggle}
          className="flex items-center justify-center w-full py-2 rounded-xl text-text-muted hover:text-text-primary hover:bg-surface-3/50 transition-all duration-200"
        >
          {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </button>
      </div>
    </aside>
  );
}
