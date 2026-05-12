import React, { useState, useRef } from 'react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { QRCodeCanvas } from 'qrcode.react';
import { db, storage, handleFirestoreError, OperationType } from '../lib/firebase';
import { motion, AnimatePresence } from 'motion/react';
import { Link as LinkIcon, Video, Lock, Send, Copy, Check, ExternalLink, QrCode, Upload, FileVideo, Globe, Loader2 } from 'lucide-react';
import { cn } from '../lib/utils';

export function CreateView() {
  const [sourceType, setSourceType] = useState<'url' | 'file'>('url');
  const [url, setUrl] = useState('');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [password, setPassword] = useState('');
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [createdId, setCreatedId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.type.startsWith('video/')) {
        setVideoFile(file);
        if (!title) setTitle(file.name.split('.')[0]);
      } else {
        alert('Please select a valid video file.');
        e.target.value = '';
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) return;
    if (sourceType === 'url' && !url) return;
    if (sourceType === 'file' && !videoFile) return;

    setLoading(true);
    try {
      let finalUrl = url;

      if (sourceType === 'file' && videoFile) {
        const storageRef = ref(storage, `videos/${Date.now()}-${videoFile.name}`);
        const uploadTask = uploadBytesResumable(storageRef, videoFile);

        finalUrl = await new Promise((resolve, reject) => {
          uploadTask.on(
            'state_changed',
            (snapshot) => {
              const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
              setUploadProgress(progress);
            },
            (error) => reject(error),
            async () => {
              const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
              resolve(downloadURL);
            }
          );
        });
      }

      const docRef = await addDoc(collection(db, 'videos'), {
        url: finalUrl,
        password,
        title: title || 'Secure Video Share',
        createdAt: serverTimestamp(),
      });
      setCreatedId(docRef.id);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'videos');
    } finally {
      setLoading(false);
      setUploadProgress(0);
    }
  };

  const shareUrl = createdId ? `${window.location.origin}/${createdId}` : '';

  const copyToClipboard = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isFormValid = password && (sourceType === 'url' ? url : videoFile);

  return (
    <div className="space-y-8">
      <div className="text-center max-w-2xl mx-auto space-y-4">
        <h1 className="text-4xl font-extrabold text-neutral-900 tracking-tight">
          Create a Secure Video QR
        </h1>
        <p className="text-neutral-500 text-lg">
          Upload a video or paste a link, set a password, and get a QR code to share.
          Anyone scanning the code will need the password to watch.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-8 items-start">
        {/* Form Section */}
        <section className="bg-white p-6 rounded-2xl shadow-sm border border-neutral-200">
          <div className="flex p-1 bg-neutral-100 rounded-xl mb-6">
            <button
              onClick={() => setSourceType('url')}
              className={cn(
                "flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-bold transition-all",
                sourceType === 'url' ? "bg-white text-indigo-600 shadow-sm" : "text-neutral-500 hover:text-neutral-700"
              )}
            >
              <Globe size={16} />
              Video Link
            </button>
            <button
              onClick={() => setSourceType('file')}
              className={cn(
                "flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-bold transition-all",
                sourceType === 'file' ? "bg-white text-indigo-600 shadow-sm" : "text-neutral-500 hover:text-neutral-700"
              )}
            >
              <Upload size={16} />
              Gallery Upload
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {sourceType === 'url' ? (
              <div className="space-y-2">
                <label className="text-sm font-semibold text-neutral-700 flex items-center gap-2">
                  <Video size={16} className="text-indigo-500" />
                  Video Link (YouTube, Vimeo, or direct)
                </label>
                <input
                  type="url"
                  required={sourceType === 'url'}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="w-full px-4 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                />
              </div>
            ) : (
              <div className="space-y-2">
                <label className="text-sm font-semibold text-neutral-700 flex items-center gap-2">
                  <FileVideo size={16} className="text-indigo-500" />
                  Select Video from Gallery
                </label>
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className={cn(
                    "w-full h-32 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center gap-2 cursor-pointer transition-all",
                    videoFile ? "border-indigo-300 bg-indigo-50" : "border-neutral-200 bg-neutral-50 hover:border-neutral-300"
                  )}
                >
                  <input
                    type="file"
                    ref={fileInputRef}
                    className="hidden"
                    accept="video/*"
                    onChange={handleFileChange}
                  />
                  {videoFile ? (
                    <>
                      <FileVideo className="text-indigo-600" size={32} />
                      <span className="text-sm font-medium text-indigo-900 truncate max-w-[200px]">
                        {videoFile.name}
                      </span>
                      <button 
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setVideoFile(null);
                        }}
                        className="text-xs text-indigo-500 hover:underline"
                      >
                        Change file
                      </button>
                    </>
                  ) : (
                    <>
                      <Upload className="text-neutral-400" size={32} />
                      <span className="text-sm text-neutral-500">Tap to choose video</span>
                    </>
                  )}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-sm font-semibold text-neutral-700 flex items-center gap-2">
                <Lock size={16} className="text-indigo-500" />
                Access Password
              </label>
              <input
                type="password"
                required
                placeholder="Set a secret password"
                className="w-full px-4 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-neutral-700 flex items-center gap-2">
                Optional Title
              </label>
              <input
                type="text"
                placeholder="Ex: My special video"
                className="w-full px-4 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <button
              type="submit"
              disabled={loading || !isFormValid}
              className={cn(
                "w-full py-3 px-6 rounded-xl font-bold flex flex-col items-center justify-center gap-2 transition-all transition-colors duration-200 relative overflow-hidden",
                loading || !isFormValid
                  ? "bg-neutral-100 text-neutral-400 cursor-not-allowed"
                  : "bg-indigo-600 text-white hover:bg-indigo-700 active:scale-[0.98] shadow-lg shadow-indigo-200"
              )}
            >
              {loading && uploadProgress > 0 && (
                <div 
                  className="absolute bottom-0 left-0 h-1 bg-indigo-400 transition-all duration-300" 
                  style={{ width: `${uploadProgress}%` }} 
                />
              )}
              {loading ? (
                <div className="flex items-center gap-2">
                  <Loader2 size={18} className="animate-spin" />
                  {uploadProgress > 0 ? `Uploading ${Math.round(uploadProgress)}%` : "Processing..."}
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    <Send size={18} />
                    Generate QR Code
                  </div>
                </>
              )}
            </button>
          </form>
        </section>

        {/* Preview/Result Section */}
        <section className="bg-white p-6 rounded-2xl shadow-sm border border-neutral-200 min-h-[450px] flex flex-col items-center justify-center relative overflow-hidden">
          <AnimatePresence mode="wait">
            {!createdId ? (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-center space-y-4"
              >
                <div className="w-20 h-20 bg-neutral-50 rounded-full flex items-center justify-center mx-auto border-2 border-dashed border-neutral-200">
                  <QrCode size={32} className="text-neutral-300" />
                </div>
                <p className="text-neutral-400 font-medium">Your QR code will appear here</p>
              </motion.div>
            ) : (
              <motion.div
                key="result"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="w-full space-y-6 flex flex-col items-center"
              >
                <div className="p-4 bg-white rounded-2xl shadow-xl border border-neutral-100">
                  <QRCodeCanvas
                    value={shareUrl}
                    size={200}
                    level="H"
                    includeMargin
                  />
                </div>

                <div className="w-full space-y-3">
                  <div className="flex items-center gap-2 w-full p-2 bg-neutral-50 rounded-xl border border-neutral-200">
                    <span className="text-xs font-mono truncate flex-1 px-2 text-neutral-500">
                      {shareUrl}
                    </span>
                    <button
                      onClick={copyToClipboard}
                      className="p-2 bg-white rounded-lg border border-neutral-200 hover:bg-neutral-50 transition-colors text-neutral-600"
                    >
                      {copied ? <Check size={16} className="text-emerald-500" /> : <Copy size={16} />}
                    </button>
                  </div>

                  <a
                    href={shareUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-center gap-2 w-full py-2.5 text-sm font-bold text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors"
                  >
                    <ExternalLink size={16} />
                    Preview Share Page
                  </a>
                </div>
                
                <button 
                  onClick={() => {
                    setCreatedId(null);
                    setUrl('');
                    setPassword('');
                    setTitle('');
                  }}
                  className="text-xs text-neutral-400 hover:text-neutral-600 underline"
                >
                  Create another one
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </div>
    </div>
  );
}
