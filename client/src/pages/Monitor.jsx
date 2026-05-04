import { useState, useEffect, useRef, useCallback } from 'react';
import { Monitor as MonitorIcon, Maximize2, Minimize2, Camera, Wifi, WifiOff, Play, AlertTriangle } from 'lucide-react';
import { connectSocket } from '../services/socket';
import { API_BASE } from '../services/api';

const CAMERAS = [
  { id: 'CAM-01', name: 'Shop Robbery', status: 'active', location: 'Main Entrance - Shop', feedVid: 'theft.mp4' },
  { id: 'CAM-02', name: 'Street Robbery', status: 'active', location: 'Section B - Street', feedVid: 'fight.mp4' },
  { id: 'CAM-03', name: 'Face Visible Activity', status: 'active', location: 'Main Hallway - Cam 6', feedVid: 'cam6_real.mp4' },
  { id: 'CAM-04', name: 'Gun Shooting Detection', status: 'active', location: 'Backyard - Shooting', feedVid: 'shoot.mp4' },
  { id: 'CAM-05', name: 'Normal Activity', status: 'active', location: 'Main Gate - Cam 3', feedVid: 'cam3_normal.mp4' },
  { id: 'CAM-06', name: 'Suspicious Activity', status: 'active', location: 'Parking Lot - Shadow', feedVid: 'suspicious.mp4' },
];

const DEMO_OBJECTS = [
  { label: 'Person', color: '#10b981', w: 40, h: 80 },
  { label: 'Person', color: '#10b981', w: 35, h: 70 },
  { label: 'Bag', color: '#f59e0b', w: 25, h: 25 },
];

function LiveClock() {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  return <>{time.toLocaleTimeString()}</>;
}

function SimulatedFeed({ width, height, camId }) {
  const canvasRef = useRef(null);
  const animRef = useRef(null);
  const objectsRef = useRef([]);
  const timeRef = useRef(0);

  const initObjects = useCallback(() => {
    const seed = camId.charCodeAt(4) || 1;
    const count = 2 + (seed % 3);
    const objs = [];
    for (let i = 0; i < count; i++) {
        const template = DEMO_OBJECTS[i % DEMO_OBJECTS.length];
        objs.push({
        x: (30 + (seed * 37 * (i + 1)) % 60) / 100,
        y: (40 + (seed * 23 * (i + 1)) % 40) / 100,
        vx: (0.1 + Math.random() * 0.3) * (Math.random() > 0.5 ? 1 : -1),
        vy: (0.05 + Math.random() * 0.15) * (Math.random() > 0.5 ? 1 : -1),
        ...template,
        });
    }
    objectsRef.current = objs;
  }, [camId]);

  useEffect(() => {
    initObjects();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const draw = () => {
        const cw = canvas.width;
        const ch = canvas.height;
        timeRef.current += 0.016;

        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, cw, ch);

        ctx.strokeStyle = 'rgba(51, 65, 85, 0.3)';
        ctx.lineWidth = 0.5;
        for (let x = 0; x < cw; x += 30) {
            ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, ch); ctx.stroke();
        }
        for (let y = 0; y < ch; y += 30) {
            ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(cw, y); ctx.stroke();
        }

        const scanY = (timeRef.current * 40) % ch;
        const scanGrad = ctx.createLinearGradient(0, scanY - 2, 0, scanY + 2);
        scanGrad.addColorStop(0, 'rgba(99, 102, 241, 0)');
        scanGrad.addColorStop(0.5, 'rgba(99, 102, 241, 0.4)');
        scanGrad.addColorStop(1, 'rgba(99, 102, 241, 0)');
        ctx.fillStyle = scanGrad;
        ctx.fillRect(0, scanY - 2, cw, 4);

        objectsRef.current.forEach(obj => {
            obj.x += obj.vx * 0.003;
            obj.y += obj.vy * 0.003;
            if (obj.x < 0.05 || obj.x > 0.85) obj.vx *= -1;
            if (obj.y < 0.15 || obj.y > 0.75) obj.vy *= -1;

            const bx = obj.x * cw;
            const by = obj.y * ch;
            const bw = obj.w * (cw / 320);
            const bh = obj.h * (ch / 240);

            ctx.strokeStyle = obj.color;
            ctx.lineWidth = 1.5;
            ctx.setLineDash([4, 2]);
            ctx.strokeRect(bx, by, bw, bh);
            ctx.setLineDash([]);

            const cornerLen = 6;
            ctx.lineWidth = 2;
            ctx.strokeStyle = obj.color;
            ctx.beginPath(); ctx.moveTo(bx, by + cornerLen); ctx.lineTo(bx, by); ctx.lineTo(bx + cornerLen, by); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(bx + bw - cornerLen, by); ctx.lineTo(bx + bw, by); ctx.lineTo(bx + bw, by + cornerLen); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(bx, by + bh - cornerLen); ctx.lineTo(bx, by + bh); ctx.lineTo(bx + cornerLen, by + bh); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(bx + bw - cornerLen, by + bh); ctx.lineTo(bx + bw, by + bh); ctx.lineTo(bx + bw, by + bh - cornerLen); ctx.stroke();

            const labelText = `${obj.label} ${(75 + Math.sin(timeRef.current + obj.x * 10) * 15).toFixed(0)}%`;
            ctx.font = `bold ${Math.max(9, cw / 35)}px Inter, sans-serif`;
            const metrics = ctx.measureText(labelText);
            const labelH = 14;
            ctx.fillStyle = obj.color;
            ctx.globalAlpha = 0.85;
            ctx.fillRect(bx, by - labelH - 3, metrics.width + 8, labelH + 2);
            ctx.globalAlpha = 1;
            ctx.fillStyle = '#0f172a';
            ctx.fillText(labelText, bx + 4, by - 5);
        });

        ctx.fillStyle = 'rgba(15, 23, 42, 0.7)';
        ctx.fillRect(cw - 95, 4, 91, 16);
        ctx.fillStyle = '#94a3b8';
        ctx.font = `${Math.max(9, cw / 40)}px monospace`;
        ctx.fillText(new Date().toLocaleTimeString(), cw - 91, 16);

        ctx.fillStyle = Math.sin(timeRef.current * 3) > 0 ? '#ef4444' : 'transparent';
        ctx.beginPath(); ctx.arc(12, 12, 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f87171';
        ctx.font = `bold ${Math.max(8, cw / 40)}px Inter, sans-serif`;
        ctx.fillText('REC', 20, 16);

        animRef.current = requestAnimationFrame(draw);
    };

    animRef.current = requestAnimationFrame(draw);
    return () => { if (animRef.current) cancelAnimationFrame(animRef.current); };
  }, [initObjects]);

  return (
    <canvas
        ref={canvasRef}
        width={width || 320}
        height={height || 240}
        className="w-full h-full"
        style={{ imageRendering: 'auto' }}
    />
  );
}

function DetectionCanvas({ cameraId, activeDetections }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    
    const draw = () => {
      const cw = canvas.width;
      const ch = canvas.height;
      ctx.clearRect(0, 0, cw, ch);
      
      const detections = activeDetections[cameraId];
      if (!detections) return;

      detections.forEach(det => {
        const [x1, y1, x2, y2] = det.bbox;
        // Normalize coordinates from AI (usually based on a standard resolution)
        // For simplicity, we assume normalized or resize to canvas size
        const bw = x2 - x1;
        const bh = y2 - y1;
        
        ctx.strokeStyle = det.suspicious ? '#ef4444' : '#10b981';
        ctx.lineWidth = 2;
        ctx.strokeRect(x1, y1, bw, bh);

        // Label
        const label = `${det.label.toUpperCase()} ${det.track_id ? `#${det.track_id}` : ''}`;
        ctx.font = 'bold 10px Inter, sans-serif';
        const labelMetrics = ctx.measureText(label);
        ctx.fillStyle = det.suspicious ? '#ef4444' : '#10b981';
        ctx.fillRect(x1, y1 - 15, labelMetrics.width + 10, 15);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(label, x1 + 5, y1 - 5);
      });
    };
    
    draw();
  }, [cameraId, activeDetections]);

  return (
    <canvas 
      ref={canvasRef} 
      width={640} 
      height={480} 
      className="absolute inset-0 w-full h-full pointer-events-none z-10" 
    />
  );
}

function CameraFeed({ camera, fullscreen, onToggleFullscreen, activeAlert, activeDetections }) {
  const [feedError, setFeedError] = useState(false);

  const isOffline = camera.status === 'offline';
  const hasAlert = activeAlert && (activeAlert.cameraId === camera.id || activeAlert.cameraName.includes(camera.id));
  
  const camIndex = camera.id.split('-')[1].replace(/^0/, '');

  return (
    <div className={`glass-card overflow-hidden transition-all duration-300 ${fullscreen ? 'fixed inset-4 z-50' : ''} ${hasAlert ? 'pulse-border-danger' : ''}`}>
        <div className={`flex items-center justify-between px-4 py-2.5 border-b border-border/30 ${hasAlert ? 'bg-danger/10' : ''}`}>
        <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${isOffline ? 'bg-surface-4' : hasAlert ? 'bg-danger animate-ping' : 'bg-success animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]'}`} />
            <span className={`text-sm font-medium ${hasAlert ? 'text-danger-light' : 'text-text-primary'}`}>{camera.name}</span>
            <span className="text-xs text-text-muted">({camera.id})</span>
        </div>
        <div className="flex items-center gap-1.5">
            {hasAlert && (
              <div className="flex items-center gap-1 text-[10px] font-bold text-danger-light animate-pulse mr-2">
                <AlertTriangle size={12} />
                <span>ACTIVE ALERT</span>
              </div>
            )}
            <button
            onClick={onToggleFullscreen}
            className="p-1.5 rounded-lg hover:bg-surface-3/50 text-text-muted hover:text-text-primary transition-all"
            >
            {fullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            </button>
        </div>
        </div>

        <div className={`relative bg-black ${fullscreen ? 'h-[calc(100%-44px)]' : 'aspect-video'}`}>
        {isOffline ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-surface">
            <Camera size={32} className="text-text-muted/20 mb-2" />
            <p className="text-sm text-text-muted">Camera Offline</p>
            <p className="text-xs text-text-muted/50 mt-0.5">{camera.location}</p>
            </div>
        ) : (
            <div className="relative w-full h-full">
                {/* LIVE MJPEG STREAM FROM API */}
                <img 
                    src={`http://localhost:8001/video_feed/cam${camIndex}`}
                    alt={`CCTV Feed ${camera.id}`}
                    className="w-full h-full object-cover"
                    onError={() => setFeedError(true)}
                />
                
                {/* AI Detection Overlay */}
                <DetectionCanvas cameraId={camera.id} activeDetections={activeDetections} />
                
                <div className="absolute top-2 left-2 flex items-center gap-2 bg-black/60 px-2 py-0.5 rounded backdrop-blur z-20">
                    <span className="w-1.5 h-1.5 rounded-full bg-danger-light shadow-[0_0_8px_rgba(239,68,68,0.8)] animate-pulse" />
                    <span className="text-[9px] font-bold text-white tracking-widest uppercase">
                        <LiveClock />
                    </span>
                </div>
                
                {feedError && (
                    <div className="absolute inset-0 flex items-center justify-center bg-surface/90">
                        <p className="text-xs text-danger-light">Connection lost to AI Service</p>
                    </div>
                )}
            </div>
        )}
        </div>
    </div>
  );
}

export default function MonitorPage() {
  const [fullscreenCam, setFullscreenCam] = useState(null);
  const [gridSize, setGridSize] = useState(6);
  const [activeAlerts, setActiveAlerts] = useState({}); // camera_id -> alert
  const [activeDetections, setActiveDetections] = useState({}); // camera_id -> list of detections

  useEffect(() => {
    const socket = connectSocket();

    socket.on('live-detection', (data) => {
        setActiveDetections(prev => ({ ...prev, [data.cameraId]: data.detections }));
        // Clear detections after a short delay if no new ones come for this camera
        setTimeout(() => {
            setActiveDetections(prev => ({ ...prev, [data.cameraId]: [] }));
        }, 1200);
    });

    socket.on('new-alert', (alert) => {
        if (alert.priority === 'high' || alert.priority === 'medium') {
            setActiveAlerts(prev => ({ ...prev, [alert.cameraId]: alert }));
            
            // Auto-clear low priority alerts after 10s
            if (alert.priority === 'medium') {
                setTimeout(() => {
                    setActiveAlerts(prev => {
                        const next = { ...prev };
                        delete next[alert.cameraId];
                        return next;
                    });
                }, 10000);
            }
        }
    });

    socket.on('alert-resolved', (alert) => {
        setActiveAlerts(prev => {
            const next = { ...prev };
            delete next[alert.cameraId];
            return next;
        });
    });

    return () => {
        socket.off('new-alert');
        socket.off('alert-resolved');
    };
  }, []);

  return (
    <div className="space-y-6">
        <div className="flex items-center justify-between animate-fade-in">
        <div>
            <h1 className="text-2xl font-bold text-text-primary flex items-center gap-2">
            <MonitorIcon size={24} className="text-primary-light" />
            Live Dataset Monitoring
            </h1>
            <p className="text-sm text-text-muted mt-0.5">Real-time real CCTV datasets streaming via local API</p>
        </div>
        <div className="flex items-center gap-2">
            <select
            value={gridSize}
            onChange={(e) => setGridSize(Number(e.target.value))}
            className="input-field w-auto text-xs py-2 px-3"
            >
            <option value={4}>2x2 Grid</option>
            <option value={6}>2x3 Grid</option>
            <option value={9}>3x3 Grid</option>
            </select>
        </div>
        </div>

        <div className="flex items-center gap-4 animate-fade-in" style={{ animationDelay: '0.05s' }}>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-success/10 border border-success/20">
            <span className="w-1.5 h-1.5 rounded-full bg-success" />
            <span className="text-xs font-medium text-success-light">{CAMERAS.filter(c => c.status === 'active').length} Active</span>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-3/50 border border-border/30">
            <span className="w-1.5 h-1.5 rounded-full bg-surface-4" />
            <span className="text-xs font-medium text-text-muted">{CAMERAS.filter(c => c.status === 'offline').length} Offline</span>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-primary/10 border border-primary/20">
            <span className="w-1.5 h-1.5 rounded-full bg-primary shadow-[0_0_8px_rgba(99,102,241,0.8)] animate-pulse" />
            <span className="text-xs font-medium text-primary-light">YOLOv8 Detection Active</span>
        </div>
        </div>

        <div className={`grid gap-4 ${
        gridSize <= 4 ? 'grid-cols-1 md:grid-cols-2' :
        gridSize <= 6 ? 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3' :
        'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'
        }`}>
        {CAMERAS.slice(0, gridSize).map((cam) => (
            <CameraFeed
            key={cam.id}
            camera={cam}
            fullscreen={fullscreenCam === cam.id}
            activeAlert={activeAlerts[cam.id]}
            activeDetections={activeDetections}
            onToggleFullscreen={() => setFullscreenCam(fullscreenCam === cam.id ? null : cam.id)}
            />
        ))}
        </div>

        {fullscreenCam && (
        <div className="fixed inset-0 bg-black/90 z-40 backdrop-blur" onClick={() => setFullscreenCam(null)} />
        )}
    </div>
  );
}
