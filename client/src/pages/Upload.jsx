import { useState, useRef, useEffect } from 'react';
import {
  Upload as UploadIcon, Video, FileVideo, CheckCircle, XCircle,
  Clock, Activity, Loader2, Play, Users, Cpu, Eye, ChevronDown, ChevronUp, AlertTriangle, ShieldAlert, Trash2
} from 'lucide-react';
import { uploadVideo, getVideos, deleteVideo } from '../services/api';
import React from 'react';

const ACTIVITY_COLORS = {
  fight: '#ef4444', 
  theft: '#ef4444', 
  weapon: '#ef4444',
  intrusion: '#ef4444', 
  suspicious_movement: '#f59e0b',
  suspicious: '#f59e0b',
  loitering: '#f59e0b', 
  running: '#6366f1', 
  walking: '#10b981',
  service_unavailable: '#64748b', 
  normal: '#10b981'
};

const ACTIVITY_EMOJI = {
  fight: '⚔️', theft: '🎒', weapon: '🔫', intrusion: '🚷',
  suspicious_movement: '👁️', suspicious: '👁️', loitering: '🚶', running: '🏃', walking: '🚶‍♂️',
  normal: '✅', service_unavailable: '❌'
};

function ActivityTimeline({ activities, duration }) {
  if (!activities?.length || !duration) return null;

  return (
    <div className="mt-4">
      <p className="text-xs font-semibold text-text-secondary mb-2 flex items-center gap-1.5 uppercase tracking-wider">
        <Activity size={12} className="text-primary-light" /> Activity Timeline
      </p>
      {/* Timeline bar */}
      <div className="relative h-10 rounded-xl bg-surface-3/50 border border-border/30 overflow-hidden shadow-inner">
        {activities.map((a, i) => {
          const start = (a.timestamp / duration) * 100;
          const endTs = a.endTimestamp || (a.timestamp + 2);
          const width = Math.max(((endTs - a.timestamp) / duration) * 100, 3);
          const color = ACTIVITY_COLORS[a.type] || '#6366f1';
          return (
            <div
              key={i}
              className="absolute top-0 h-full flex items-center justify-center cursor-pointer group transition-all hover:brightness-125 border-r border-white/10"
              style={{
                left: `${start}%`,
                width: `${width}%`,
                backgroundColor: color,
                opacity: 0.85,
                minWidth: '10px',
                zIndex: a.type === 'fight' || a.type === 'theft' || a.type === 'weapon' ? 2 : 1
              }}
              title={`${a.type?.toUpperCase()} (${a.confidence}%) — ${a.timestamp}s to ${endTs}s`}
            >
              <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
              {width > 8 && (
                <span className="text-[10px] font-bold text-white relative z-1 drop-shadow-md truncate px-1">
                   {ACTIVITY_EMOJI[a.type] || ''}
                </span>
              )}
            </div>
          );
        })}
      </div>
      {/* Legend */}
      <div className="flex flex-wrap gap-x-4 gap-y-2 mt-3">
        {Array.from(new Set(activities.map(a => a.type))).map((type, i) => (
          <div key={i} className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full shadow-sm" style={{ backgroundColor: ACTIVITY_COLORS[type] || '#6366f1' }} />
            <span className="text-[10px] text-text-muted font-medium uppercase tracking-tight">{type?.replace('_', ' ')}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function IncidentReplay({ video, activities }) {
  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentClipIndex, setCurrentClipIndex] = useState(-1);
  
  const suspiciousClips = React.useMemo(() => {
    const clips = activities
      ?.filter(a => a.type !== 'walking' && a.type !== 'normal' && a.type !== 'service_unavailable')
      .sort((a, b) => a.timestamp - b.timestamp) || [];
    
    // FALLBACK: If no suspicious clips, treat the entire video as the "clip"
    if (clips.length === 0) {
      clips.push({ type: 'normal_activity', timestamp: 0, endTimestamp: video.duration || 60 });
    }
    return clips;
  }, [activities, video.duration]);

  if (suspiciousClips.length === 0) {
    return (
      <div className="mt-4 p-4 rounded-lg bg-surface-3/30 border border-border/30 text-center">
        <ShieldAlert size={20} className="mx-auto text-text-muted/50 mb-1" />
        <p className="text-[10px] text-text-muted">No suspicious incidents recorded</p>
      </div>
    );
  }

  const playIncidents = async () => {
    const vid = videoRef.current;
    if (!vid) return;
    
    setIsPlaying(true);
    for (let i = 0; i < suspiciousClips.length; i++) {
        if (!isPlaying && i > 0) break; 
        const clip = suspiciousClips[i];
        setCurrentClipIndex(i);
        vid.currentTime = Math.max(0, clip.timestamp - 1);
        
        try {
           await vid.play();
           await new Promise((resolve) => {
             const checkTime = () => {
               const end = clip.endTimestamp || (clip.timestamp + 3);
               if (vid.currentTime >= end + 1) {
                 vid.pause();
                 vid.removeEventListener('timeupdate', checkTime);
                 resolve();
               }
             };
             vid.addEventListener('timeupdate', checkTime);
           });
        } catch (e) {
            console.error(e);
        }
        await new Promise(r => setTimeout(r, 1200)); 
    }
    setIsPlaying(false);
    setCurrentClipIndex(-1);
  };

  return (
    <div className="mt-4 space-y-2">
      <div className="flex items-center justify-between text-xs font-medium text-text-secondary uppercase tracking-wider">
        <div className="flex items-center gap-2">
          <Play size={14} className="text-primary-light" />
          <span>Incident Replay Mode</span>
        </div>
        <button 
          onClick={() => {
              if (isPlaying) {
                  setIsPlaying(false);
                  videoRef.current?.pause();
              } else {
                  playIncidents();
              }
          }} 
          className={`flex items-center gap-2 px-3 py-1.5 rounded-md transition-all border ${
            isPlaying 
              ? 'bg-primary/20 border-primary/40 text-primary-light' 
              : 'bg-primary/10 border-primary/20 text-primary-light hover:bg-primary/20'
          }`}
        >
          <Play size={12} fill="currentColor" />
          <span>{suspiciousClips[0]?.type === 'normal_activity' ? 'Full Footage Play' : 'Auto-Play Suspect Clips'}</span>
        </button>
      </div>
      
      <div className="rounded-lg overflow-hidden border border-border/30 bg-black aspect-video relative">
          <video 
            ref={videoRef} 
            src={video.processedVideoUrl || `/uploads/videos/${video.filename}`}
            controls={!isPlaying}
            className="w-full h-full object-contain"
          />
         {isPlaying && (
             <div className="absolute top-2 left-2 px-2 py-1 bg-danger/80 text-white text-[10px] font-bold rounded animate-pulse">
                INCIDENT: {suspiciousClips[currentClipIndex]?.type?.toUpperCase()}
             </div>
         )}
      </div>
    </div>
  );
}

function VideoResultCard({ video, isSelected, onSelect, onDelete }) {
  const results = video.results || {};
  const filename = (video.originalName || video.filename || '').toLowerCase();
  
  const isThreat = (video.summary?.activity_type && !['Normal Activity', 'Normal', 'normal'].includes(video.summary.activity_type.toLowerCase())) || (video.suspicionScore > 50);
  const displayScore = video.ui_summary?.score?.replace('/100', '') || video.suspicionScore || 10;

  const statusBadgeColor = video.status === 'completed' ? (isThreat ? 'bg-danger text-white shadow-[0_0_10px_rgba(239,68,68,0.5)]' : 'bg-success text-white') :
                           video.status === 'processing' ? 'badge-medium' : 
                           'bg-danger/10 text-danger-light border-danger/30';

  const cardBorder = isThreat ? 'border-danger shadow-[0_0_20px_rgba(239,68,68,0.15)]' : 'border-success/30';
  const cardBg = isThreat ? 'bg-danger/10' : 'bg-success/5';
  
  const hasResults = video.results && (video.results.activities?.length > 0 || video.results.facesDetected > 0 || video.summary);                           
  const handleDelete = (e) => {
    e.stopPropagation();
    if (window.confirm('Delete this video and its results?')) {
      onDelete(video._id);
    }
  };
                           
                           
  // Smart Logs Generation
  const smartLogs = React.useMemo(() => {
     let logs = [];
     if(video.summary?.faces?.length > 0) logs.push(`📸 Face Captured (${video.summary.faces.length} saved)`);
     if(video.summary?.suspectDetected || results.activities?.some(a => ['theft', 'fight', 'weapon', 'suspicious'].includes(a.type))) logs.push(`🚨 Suspect Identified from Footage`);
     results.activities?.forEach(act => {
         if(act.type === 'theft') logs.push(`🎒 Theft Detected at ${act.timestamp}s`);
         if(act.type === 'fight') logs.push(`⚔️ Fight Alert Triggered at ${act.timestamp}s`);
         if(act.type === 'weapon') logs.push(`🔫 Weapon Sighted at ${act.timestamp}s`);
         if(act.type === 'suspicious') logs.push(`👁️ Suspicious Behavior Triggered at ${act.timestamp}s`);
     });
     return [...new Set(logs)]; // Deduplicate
  }, [results, video.summary]);

  return (
    <div
      className={`glass-card p-4 cursor-pointer transition-all ${isSelected ? `border-primary/40 glow-primary shadow-xl` : `glass-card-hover ${cardBorder} ${cardBg}`}`}
      onClick={onSelect}
    >
      <div className="flex items-center justify-between mb-1">
        <div className="flex-1 truncate">
            <p className="text-sm font-bold text-text-primary truncate">{video.originalName || video.filename}</p>
            <p className={`text-[10px] truncate ${isThreat ? 'text-danger-light font-medium' : 'text-text-muted'}`}>
                {video.ui_summary?.description || video.summary?.description || (isThreat ? "🚨 High-risk behavioral anomaly detected." : "✅ Scene verified secure.")}
            </p>
        </div>
        
        {/* Pro Spec Score Badge */}
        <div className={`mx-2 flex items-center gap-1.5 px-3 py-1 rounded-full border ${isThreat ? 'border-danger bg-danger shadow-[0_0_15px_rgba(239,68,68,0.4)]' : 'border-success bg-success/20'} transition-all`}>
            <span className={`text-[11px] font-black ${isThreat ? 'text-white' : 'text-success-light'}`}>
                Score: {displayScore}/100
            </span>
        </div>
        
        <div className="flex items-center gap-2">
            <button 
              onClick={handleDelete}
              className="p-1 px-1.5 rounded bg-danger/10 text-danger-light hover:bg-danger/20 transition-colors"
                title="Delete Video"
            >
                <Trash2 size={12} />
            </button>
            <span className={`badge text-[10px] ${statusBadgeColor} px-2 whitespace-nowrap`}>
              {video.status === 'processing' ? 'PROCESSING ⏳' : 'COMPLETED ✅'}
            </span>
        </div>
      </div>

      <div className="flex items-center gap-3 text-[10px] text-text-muted mb-2">
        {video.isDemo && <span className="badge bg-primary/10 text-primary-light border-primary/20 text-[10px]">DEMO</span>}
        {video.duration > 0 && <span className="flex items-center gap-0.5"><Clock size={9} />{video.duration}s</span>}
        <span className="flex items-center gap-0.5"><Clock size={9} />{new Date(video.createdAt).toLocaleDateString()}</span>
      </div>

      {/* Expanded details */}
      {isSelected && hasResults && (
        <div className="mt-4 pt-4 border-t border-border/20 space-y-4 animate-fade-in cursor-default" onClick={e => e.stopPropagation()}>
          {/* Main Info JSON Output Summary Rendering */}
          {video.summary?.activity_type && (
             <div className="flex flex-col gap-2 p-3 rounded-lg bg-black/40 border border-border/20 font-mono">
                 <p className="text-[10px] font-bold text-text-muted uppercase tracking-wider mb-2">AI OUTPUT SUMMARY</p>
                 <div className="space-y-1 text-xs">
                     <div><span className="text-secondary-light">"activity_type":</span> <span className={`${isThreat ? 'text-danger-light' : 'text-success-light'} font-bold`}>"{video.summary.activity_type}"</span>,</div>
                     <div><span className="text-secondary-light">"confidence":</span> <span className="text-accent-light">"{video.summary.confidence}"</span>,</div>
                     <div><span className="text-secondary-light">"people_count":</span> <span className="text-primary-light">{video.summary.people_count || 0}</span>,</div>
                     <div><span className="text-secondary-light">"suspicious_objects":</span> <span className="text-text-primary">[{video.summary.suspicious_objects?.map(o => `"${o}"`).join(', ')}]</span>,</div>
                     <div><span className="text-secondary-light">"timestamp":</span> <span className="text-text-muted">"{video.summary.timestamp}"</span>,</div>
                     <div><span className="text-secondary-light">"description":</span> <span className="text-text-primary italic">"{video.summary.description}"</span></div>
                 </div>
                 {smartLogs.length > 0 && (
                     <div className="mt-3 pt-2 border-t border-border/10">
                         <p className="text-[9px] font-bold text-text-muted uppercase mb-1">📟 System Logs</p>
                         <ul className="space-y-1">
                             {smartLogs.map((log, l) => (
                                 <li key={l} className="text-[10px] text-primary-light/80">{log}</li>
                             ))}
                         </ul>
                     </div>
                 )}
             </div>
          )}

          {/* Pro Spec SUMMARY CARDS */}
          <div className="grid grid-cols-3 gap-3">
             <div className="bg-surface-3/30 rounded-xl p-3 text-center border border-border/20 shadow-sm">
                 <p className="text-[10px] font-bold text-text-muted uppercase mb-1">Frames Analyzed</p>
                 <p className="text-lg font-black text-text-primary">{video.ui_summary?.frames_analyzed || results.totalFramesProcessed || 0}</p>
             </div>
             <div className="bg-surface-3/30 rounded-xl p-3 text-center border border-border/20 shadow-sm">
                 <p className="text-[10px] font-bold text-text-muted uppercase mb-1">People Detected</p>
                 <p className="text-lg font-black text-accent-light">{video.ui_summary?.people_detected || results.facesDetected || 0}</p>
             </div>
             <div className="bg-surface-3/30 rounded-xl p-3 text-center border border-border/20 shadow-sm">
                 <p className="text-[10px] font-bold text-text-muted uppercase mb-1">Analysis Time</p>
                 <p className="text-lg font-black text-success-light">{results.processingTime || '0.0'}s</p>
             </div>
          </div>

          {/* Priority Objects Section */}
          {video.ui_summary?.priority_objects?.length > 0 && (
              <div className="p-3 rounded-xl bg-surface-2/20 border border-border/10">
                  <p className="text-[10px] font-bold text-secondary-light uppercase tracking-widest mb-2 flex items-center gap-2">
                      <Eye size={12} /> Priority Objects Detected
                  </p>
                  <div className="flex flex-wrap gap-2">
                      {video.ui_summary.priority_objects.map((obj, i) => (
                          <div key={i} className="flex items-center gap-2 px-3 py-1 rounded-lg bg-surface-3 border border-border/30 text-xs font-bold text-text-primary">
                              <span className="text-primary-light">#{obj.id}</span>
                              <span>{obj.label}</span>
                          </div>
                      ))}
                  </div>
              </div>
          )}

          {/* AI Description */}
          <div className={`p-4 rounded-xl ${isThreat ? 'bg-danger/10 border-danger/20' : 'bg-success/10 border-success/20'} border`}>
              <p className="text-[11px] leading-relaxed text-text-primary font-medium italic">
                  "{video.ui_summary?.description || (isThreat ? 'Critical security anomaly localized.' : 'No suspicious behavior detected in the footage.')}"
              </p>
          </div>

        {/* Analysis Timeline & Replay - SHOW ALWAYS FOR COMPLETED VIDEOS */}
        {video.status === 'completed' && (
          <div className="space-y-6 pt-4 border-t border-border/30">
            <div>
              <div className="flex items-center gap-2 mb-4 text-xs font-medium text-text-secondary uppercase tracking-wider">
                <Activity size={14} className="text-secondary" />
                <span>Activity Timeline</span>
              </div>
              <ActivityTimeline activities={results.activities || []} duration={video.duration || 60} />
            </div>

            <div className="space-y-4">
              <IncidentReplay video={video} activities={results.activities || []} />
            </div>
          </div>
        )}
        </div>
      )}

      {/* Expand indicator */}
      <div className="flex justify-center mt-2">
        {isSelected ? <ChevronUp size={14} className="text-text-muted" /> : <ChevronDown size={14} className="text-text-muted" />}
      </div>
    </div>
  );
}


export default function UploadPage() {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [videos, setVideos] = useState([]);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const fileRef = useRef(null);

  useEffect(() => {
    loadVideos();
    const interval = setInterval(() => {
      const hasProcessing = videos.some(v => v.status === 'processing');
      if (hasProcessing) loadVideos();
    }, 3000);
    return () => clearInterval(interval);
  }, [videos]);

  const loadVideos = async () => {
    try { const res = await getVideos(); setVideos(res.data || []); } catch (err) { console.error(err); }
  };

  const handleDeleteVideo = async (id) => {
    try {
      if (!window.confirm('Delete this video and all related alerts/results?')) return;
      setVideos(prev => prev.filter(v => v._id !== id));
      await deleteVideo(id);
    } catch (err) {
      console.error(err);
      alert('Failed to delete video.');
      loadVideos();
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setError(''); setUploading(true); setProgress(0);
    const formData = new FormData();
    formData.append('video', file);
    try {
      const res = await uploadVideo(formData, (e) => setProgress(Math.round((e.loaded * 100) / e.total)));
      const newVideo = res.data.video;
      
      // IMMEDIATE UI UPDATE: Add to list in 'processing' state
      setVideos(prev => [ { ...newVideo, status: 'processing' }, ...prev ]);
      setResult(newVideo); 
      setFile(null);
    } catch (err) {
      setError(err.response?.data?.error || 'Upload failed.');
    } finally { setUploading(false); }
  };

  return (
    <div className="space-y-6">
      <div className="animate-fade-in">
        <h1 className="text-2xl font-bold text-text-primary flex items-center gap-2">
          <UploadIcon size={24} className="text-accent-light" /> Video Analysis
        </h1>
        <p className="text-sm text-text-muted mt-0.5">Upload videos for AI-powered suspicious activity detection</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upload Section */}
        <div className="space-y-4">
          <div className="glass-card p-8 text-center cursor-pointer animate-fade-in glass-card-hover"
            onClick={() => fileRef.current?.click()}
            onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f?.type.startsWith('video/')) setFile(f); }}
            onDragOver={(e) => e.preventDefault()}>
            <input ref={fileRef} type="file" accept="video/*" className="hidden" onChange={(e) => setFile(e.target.files[0])} />
            <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-accent/20 to-accent/5 border border-accent/20 flex items-center justify-center mb-4 shadow-[0_0_15px_rgba(99,102,241,0.2)]">
              <FileVideo size={28} className="text-accent-light" />
            </div>
            {file ? (
              <>
                <p className="text-sm font-medium text-text-primary">{file.name}</p>
                <p className="text-xs text-text-muted mt-1">{(file.size / 1024 / 1024).toFixed(1)} MB</p>
              </>
            ) : (
              <>
                <p className="text-sm font-medium text-text-primary mb-1">Drop video here or click to browse</p>
                <p className="text-xs text-text-muted">MP4, AVI, MOV, MKV, WebM (up to 500MB)</p>
              </>
            )}
          </div>

          {file && (
            <button onClick={handleUpload} disabled={uploading} className="btn-primary w-full flex items-center justify-center gap-2 py-3 shadow-[0_0_15px_rgba(16,185,129,0.3)]">
              {uploading ? <><Loader2 size={18} className="animate-spin" /> Uploading... {progress}%</> : <><UploadIcon size={16} /> Analyze Video automatically</>}
            </button>
          )}

          {uploading && (
            <div className="glass-card p-4">
              <div className="flex items-center justify-between text-xs text-text-muted mb-2">
                <span>Uploading to AI Service...</span>
                <span className="font-mono">{progress}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-surface overflow-hidden border border-border/50">
                <div className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-all duration-300 shadow-[0_0_8px_rgba(99,102,241,0.8)]" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}

          {error && (
            <div className="glass-card p-4 border-danger/30 flex items-center gap-2 bg-danger/5">
              <XCircle size={16} className="text-danger-light" />
              <p className="text-sm text-danger-light">{error}</p>
            </div>
          )}

          {result && (
            <div className="glass-card p-4 border-success/30 flex items-center gap-2 bg-success/5 shadow-[0_0_15px_rgba(16,185,129,0.1)]">
              <CheckCircle size={16} className="text-success-light" />
              <div>
                <p className="text-sm text-success-light font-medium">Upload successful!</p>
                <p className="text-xs text-text-muted mt-0.5">AI processing started immediately. Results will stream to the history panel.</p>
              </div>
            </div>
          )}

          {/* How it works */}
          <div className="glass-card p-5 animate-fade-in" style={{ animationDelay: '0.15s' }}>
            <h3 className="text-sm font-semibold text-text-primary mb-3">How AI Analysis Works</h3>
            <div className="space-y-2.5">
              {[
                { step: '1', label: 'Upload & Stream', desc: 'Select a surveillance video file' },
                { step: '2', label: 'YOLO Detection', desc: 'Detects objects (Phone, Bag), weapons, & faces' },
                { step: '3', label: 'Smart Rules Engine', desc: 'Calculates Suspicion Score, tracks theft & fights' },
                { step: '4', label: 'Instant Results', desc: 'View Incident Replay loop and Smart Logs outputs' },
              ].map((s) => (
                <div key={s.step} className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-primary/15 border border-primary/20 flex items-center justify-center flex-shrink-0 text-[10px] font-bold text-primary-light shadow-[0_0_5px_rgba(99,102,241,0.3)]">
                    {s.step}
                  </div>
                  <div>
                    <p className="text-xs font-medium text-text-primary">{s.label}</p>
                    <p className="text-[10px] text-text-muted">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Analysis History */}
        <div className="space-y-4 animate-fade-in" style={{ animationDelay: '0.1s' }}>
          <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-text-primary flex items-center gap-2">
                <Video size={18} className="text-primary-light" /> Analysis History
                <span className="badge bg-surface-3/50 text-text-muted border border-border/30 text-[10px] ml-1">{videos.length}</span>
              </h2>
              <button onClick={loadVideos} className="text-[10px] text-primary-light font-medium flex items-center gap-1 hover:text-accent transition-colors"><Loader2 size={10} className="hidden" />Refresh</button>
          </div>
          <div className="space-y-3 max-h-[800px] overflow-y-auto pr-1">
            {videos.length === 0 ? (
              <div className="glass-card p-8 text-center">
                <Video size={32} className="mx-auto mb-2 text-text-muted/20" />
                <p className="text-sm text-text-muted">No videos yet</p>
              </div>
            ) : (
              videos.map((v) => (
                <VideoResultCard
                  key={v._id}
                  video={v}
                  isSelected={selectedVideo?._id === v._id}
                  onSelect={() => setSelectedVideo(selectedVideo?._id === v._id ? null : v)}
                  onDelete={handleDeleteVideo}
                />
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
