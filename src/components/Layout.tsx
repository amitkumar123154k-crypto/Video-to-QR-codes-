import { Outlet, Link } from 'react-router-dom';
import { QrCode, Shield } from 'lucide-react';
import { motion } from 'motion/react';

export function Layout() {
  return (
    <div className="min-h-screen bg-neutral-50 font-sans text-neutral-900">
      <header className="bg-white border-b border-neutral-200 sticky top-0 z-50">
        <nav className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 group">
            <div className="bg-indigo-600 p-2 rounded-lg text-white group-hover:bg-indigo-700 transition-colors">
              <QrCode size={20} />
            </div>
            <span className="font-bold text-xl tracking-tight text-neutral-900">SecureQR</span>
          </Link>
          <div className="flex items-center gap-4 text-sm font-medium text-neutral-500">
            <span className="flex items-center gap-1">
              <Shield size={14} className="text-emerald-500" />
              Password Protected
            </span>
          </div>
        </nav>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <Outlet />
        </motion.div>
      </main>

      <footer className="max-w-4xl mx-auto px-4 py-12 border-t border-neutral-200 mt-12 text-center text-neutral-400 text-sm">
        <p>&copy; {new Date().getFullYear()} SecureQR Video Sharing. Private & Secure.</p>
      </footer>
    </div>
  );
}
