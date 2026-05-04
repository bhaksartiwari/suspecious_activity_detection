import { useState, useEffect } from 'react';
import { getFaces, API_BASE, deleteFace } from '../services/api';
import { connectSocket } from '../services/socket';
import { Users, Camera, Clock, User, RefreshCw, Search, ZoomIn, X, Trash2 } from 'lucide-react';

export default function FaceGallery() {
  const [faces, setFaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [lightbox, setLightbox] = useState(null);

  useEffect(() => {
    loadFaces();
    const socket = connectSocket();
    socket.on('new-face', (face) => {
      console.log('📢 New face received via socket:', face);
      setFaces(prev => [face, ...prev]);
      setTotal(prev => prev + 1);
    });
    return () => { 
      socket.off('new-face');
    };
  }, []);

  const loadFaces = async () => {
    try {
      setLoading(true);
      const res = await getFaces({ limit: 100 });
      if (res.data && res.data.faces) {
        setFaces(res.data.faces);
        setTotal(res.data.total || res.data.faces.length);
      }
    } catch (err) {
      console.error('Failed to load faces:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id, e) => {
    if (e) e.stopPropagation(); // Don't trigger lightbox
    if (!window.confirm('Are you sure you want to delete this face capture?')) return;

    try {
      // Optimistic UI
      setFaces(prev => prev.filter(f => f._id !== id));
      setTotal(prev => prev - 1);

      await deleteFace(id);
    } catch (err) {
      console.error('Failed to delete face:', err);
      alert('Failed to delete face entry.');
      loadFaces(); // Revert on failure
    }
  };

  const getInitials = (label) => {
    if (!label || label === 'Unknown') return '?';
    return label.split(' ').map(w => w[0]).join('').toUpperCase();
  };

  const getColor = (index) => {
    const colors = [
      'from-primary to-indigo-600', 'from-accent to-teal-600',
      'from-pink-500 to-rose-600', 'from-amber-500 to-orange-600',
      'from-emerald-500 to-green-600', 'from-violet-500 to-purple-600',
      'from-cyan-500 to-blue-600', 'from-red-500 to-rose-700',
    ];
    return colors[index % colors.length];
  };

  const getImageUrl = (face) => {
    if (!face.imageUrl) return null;
    if (face.imageUrl.startsWith('http')) return face.imageUrl;
    // Serve from Node.js backend which hosts /faces/
    return `${API_BASE}${face.imageUrl}`;
  };

  const filteredFaces = search
    ? faces.filter(f =>
        (f.personLabel || '').toLowerCase().includes(search.toLowerCase()) ||
        (f.cameraName || '').toLowerCase().includes(search.toLowerCase()) ||
        (f.cameraId || '').toLowerCase().includes(search.toLowerCase())
      )
    : faces;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between animate-fade-in">
        <div>
          <h1 className="text-2xl font-bold text-text-primary flex items-center gap-2">
            <Users size={24} className="text-accent-light" />
            Face Captures
          </h1>
          <p className="text-sm text-text-muted mt-0.5">{total} faces captured from surveillance feeds</p>
        </div>
        <button onClick={loadFaces} className="btn-primary flex items-center gap-2 text-xs">
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* Search Bar */}
      <div className="glass-card p-4 animate-fade-in" style={{ animationDelay: '0.05s' }}>
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, camera, or ID..."
            className="input-field pl-10"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {[...Array(12)].map((_, i) => (
            <div key={i} className="aspect-square skeleton rounded-2xl" />
          ))}
        </div>
      ) : filteredFaces.length === 0 ? (
        <div className="glass-card p-16 text-center animate-fade-in">
          <Users size={48} className="mx-auto mb-3 text-text-muted/20" />
          <p className="text-lg font-medium text-text-muted mb-1">
            {search ? 'No matching faces found' : 'No faces captured yet'}
          </p>
          <p className="text-sm text-text-muted/60">
            {search ? 'Try adjusting your search terms.' : 'Face captures will appear here when detected from camera feeds or uploaded videos.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {filteredFaces.map((face, i) => {
            const imgUrl = getImageUrl(face);
            const isSuspect = face.personLabel?.includes('Suspect') || face.personLabel?.includes('Criminal');
            const isUpload = face.personLabel?.includes('Upload');
            
            return (
              <div key={face._id} className={`glass-card glass-card-hover overflow-hidden animate-fade-in group ${isSuspect ? 'pulse-border-danger relative' : ''}`}
                style={{ animationDelay: `${i * 0.03}s` }}>
                
                {isSuspect && (
                  <div className="absolute top-0 inset-x-0 h-1 bg-danger z-20" />
                )}
                {/* Face Image / Avatar */}
                <div
                  className="aspect-square relative overflow-hidden bg-surface cursor-pointer"
                  onClick={() => setLightbox(face)}
                >
                  {imgUrl ? (
                    <img
                      src={imgUrl}
                      alt={face.personLabel || 'Captured face'}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                      onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }}
                    />
                  ) : null}
                  <div
                    className={`w-full h-full bg-gradient-to-br ${getColor(i)} flex items-center justify-center`}
                    style={imgUrl ? { display: 'none' } : {}}
                  >
                    <span className="text-3xl font-bold text-white/80">{getInitials(face.personLabel)}</span>
                  </div>
                  {/* Hover overlay */}
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-all duration-300 flex items-center justify-center">
                    <ZoomIn size={24} className="text-white opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  </div>
                  {/* Confidence badge */}
                  <div className="absolute top-2 right-2 flex flex-col items-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={(e) => handleDelete(face._id, e)}
                      className="p-1.5 rounded-full bg-danger/80 text-white hover:bg-danger transition-colors cursor-pointer shadow-lg"
                      title="Delete Capture"
                    >
                      <Trash2 size={12} />
                    </button>
                    <span className="badge bg-black/50 text-white border-white/20 text-[10px]">
                      {face.confidence}%
                    </span>
                  </div>
                </div>

                {/* Info */}
                <div className="p-3">
                  <div className="flex items-center justify-between mb-1.5">
                    <p className={`text-sm font-bold truncate ${isSuspect ? 'text-danger-light' : 'text-text-primary'}`}>
                      {face.personLabel || 'Captured Subject'}
                    </p>
                    {isSuspect && (
                      <span className="px-1.5 py-0.5 rounded bg-danger/10 border border-danger/30 text-[8px] font-black text-danger-light animate-pulse">SUSPECT</span>
                    )}
                  </div>
                  {isUpload && (
                    <div className="mb-1.5 px-2 py-0.5 rounded bg-primary/20 border border-primary/30 w-fit">
                      <p className="text-[8px] font-bold text-primary-light uppercase">UPLOAD CASE</p>
                    </div>
                  )}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px] text-text-muted">
                        <span className="flex items-center gap-1"><Camera size={10} /> {face.cameraName || face.cameraId}</span>
                        <span className="flex items-center gap-1"><Clock size={10} /> {new Date(face.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Lightbox Modal */}
      {lightbox && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm" onClick={() => setLightbox(null)}>
          <div className="relative max-w-lg w-full mx-4 animate-fade-in" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setLightbox(null)}
              className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-surface-2 border border-border flex items-center justify-center text-text-muted hover:text-text-primary z-10"
            >
              <X size={16} />
            </button>
            <div className="glass-card overflow-hidden">
              <div className="aspect-square bg-surface">
                {getImageUrl(lightbox) ? (
                  <img
                    src={getImageUrl(lightbox)}
                    alt={lightbox.personLabel || 'Captured face'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className={`w-full h-full bg-gradient-to-br ${getColor(0)} flex items-center justify-center`}>
                    <span className="text-6xl font-bold text-white/80">{getInitials(lightbox.personLabel)}</span>
                  </div>
                )}
              </div>
              <div className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <User size={16} className="text-accent-light" />
                    <span className="text-lg font-semibold text-text-primary">{lightbox.personLabel || 'Unknown'}</span>
                  </div>
                  <span className="badge badge-active">{lightbox.confidence}% match</span>
                </div>
                <div className="flex items-center gap-6 text-sm text-text-muted">
                  <span className="flex items-center gap-1.5">
                    <Camera size={14} /> {lightbox.cameraName || lightbox.cameraId}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Clock size={14} /> {new Date(lightbox.createdAt).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
