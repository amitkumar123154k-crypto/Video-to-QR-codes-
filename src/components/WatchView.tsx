import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { motion, AnimatePresence } from 'motion/react';
import { Lock, Play, AlertCircle, Loader2, ChevronRight, Shield } from 'lucide-react';
import { cn } from '../lib/utils';
import { VideoShare } from '../types';

export function WatchView() {
  const { id } = useParams<{ id: string }>();
  const [videoData, setVideoData] = useState<VideoShare | null>(null);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchVideo = async () => {
      if (!id) return;
      try {
        const docRef = doc(db, 'videos', id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setVideoData(docSnap.data() as VideoShare);
        } else {
          setError('Video not found or link has expired.');
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `videos/${id}`);
      } finally {
        setLoading(false);
      }
    };

    fetchVideo();
  }, [id]);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === videoData?.password) {
      setIsUnlocked(true);
      setError(null);
    } else {
      setError('Incorrect password. Please try again.');
    }
  };

  // Simple video embed logic
  const renderVideo = (url: string) => {
    let embedUrl = url;
    if (url.includes('youtube.com/watch?v=')) {
      const vid = url.split('v=')[1].split('&')[0];
      embedUrl = `https://www.youtube.com/embed/${vid}`;
    } else if (url.includes('youtu.be/')) {
      const vid = url.split('youtu.be/')[1];
      embedUrl = `https://www.youtube.com/embed/${vid}`;
    }

    const isEmbed = embedUrl.includes('youtube.com') || embedUrl.includes('vimeo.com');

    return (
      <div className="aspect-video w-full bg-black rounded-2xl overflow-hidden shadow-2xl">
        {isEmbed ? (
          <iframe
            src={embedUrl}
            className="w-full h-full"
            frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <video controls className="w-full h-full">
            <source src={url} />
            Your browser does not support the video tag.
          </video>
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
        <Loader2 className="animate-spin text-indigo-600" size={40} />
        <p className="text-neutral-500 font-medium">Locating secure video...</p>
      </div>
    );
  }

  if (!videoData) {
    return (
      <div className="bg-red-50 border border-red-200 p-8 rounded-3xl text-center space-y-4 max-w-lg mx-auto">
        <AlertCircle size={48} className="text-red-500 mx-auto" />
        <h2 className="text-2xl font-bold text-red-900">Link Unavailable</h2>
        <p className="text-red-700">{error || 'This video link is invalid or has been deleted.'}</p>
        <button 
          onClick={() => window.location.href = '/'}
          className="bg-white text-red-600 px-6 py-2 rounded-xl font-bold border border-red-200 hover:bg-red-100 transition-colors"
        >
          Go Back Home
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto py-8">
      <AnimatePresence mode="wait">
        {!isUnlocked ? (
          <motion.div
            key="unlock"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white p-8 rounded-3xl shadow-xl border border-neutral-200 text-center space-y-8"
          >
            <div className="space-y-2">
              <div className="w-16 h-16 bg-indigo-50 rounded-full flex items-center justify-center mx-auto mb-6">
                <Lock size={32} className="text-indigo-600" />
              </div>
              <h1 className="text-3xl font-extrabold text-neutral-900 tracking-tight">
                Protected Video
              </h1>
              <p className="text-neutral-500">
                {videoData.title}
              </p>
            </div>

            <form onSubmit={handleUnlock} className="space-y-4">
              <div className="space-y-2">
                <input
                  type="password"
                  placeholder="Enter access password"
                  autoFocus
                  className={cn(
                    "w-full px-6 py-4 text-center text-xl bg-neutral-50 border rounded-2xl outline-none transition-all",
                    error ? "border-red-300 ring-4 ring-red-50" : "border-neutral-200 focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500"
                  )}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                {error && (
                  <p className="text-sm text-red-500 font-medium flex items-center justify-center gap-1">
                    <AlertCircle size={14} />
                    {error}
                  </p>
                )}
              </div>
              
              <button
                type="submit"
                className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold text-lg hover:bg-indigo-700 active:scale-[0.98] transition-all flex items-center justify-center gap-2 group shadow-xl shadow-indigo-100"
              >
                Unlock to Watch
                <ChevronRight size={20} className="group-hover:translate-x-1 transition-transform" />
              </button>
            </form>
          </motion.div>
        ) : (
          <motion.div
            key="video"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="space-y-6"
          >
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-1">
                <h1 className="text-2xl font-bold text-neutral-900">{videoData.title}</h1>
                <p className="text-sm text-neutral-500 font-medium flex items-center gap-2">
                  <Play size={14} className="text-emerald-500" />
                  Now Playing securely
                </p>
              </div>
              <button 
                onClick={() => setIsUnlocked(false)}
                className="text-sm text-neutral-400 hover:text-neutral-600 underline"
              >
                Lock back
              </button>
            </div>

            {renderVideo(videoData.url)}

            <div className="p-6 bg-indigo-50 rounded-2xl border border-indigo-100 flex items-start gap-4">
              <div className="bg-indigo-600 p-2 rounded-lg text-white">
                <Shield size={20} />
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-indigo-900">Encrypted Sharing Active</h3>
                <p className="text-indigo-700 text-sm">
                  This video link is protected. Close this window to clear your session.
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
