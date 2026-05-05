/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { auth, db } from './lib/firebase';
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { Layout } from './components/Layout';
import { Dashboard } from './views/Dashboard';
import { Orders } from './views/Orders';
import { Inventory } from './views/Inventory';
import { Analytics } from './views/Analytics';
import { UserProfile } from './types';
import { LogIn, Loader2, Zap, MessageSquare, Package, BarChart3 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentView, setCurrentView] = useState('dashboard');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      if (user) {
        const docRef = doc(db, 'users', user.uid);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          setProfile(docSnap.data() as UserProfile);
        } else {
          const newProfile: UserProfile = {
            uid: user.uid,
            email: user.email!,
            plan: 'free',
            createdAt: serverTimestamp(),
          };
          await setDoc(docRef, newProfile);
          setProfile(newProfile);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Login failed", error);
    }
  };

  const handleLogout = () => signOut(auth);

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 selection:bg-blue-100">
        {/* Navigation */}
        <nav className="p-6 max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-tr from-blue-600 to-indigo-500 rounded-xl flex items-center justify-center shadow-lg shadow-blue-100">
              <Zap className="w-6 h-6 text-white fill-white" />
            </div>
            <span className="font-black text-xl text-slate-900 tracking-tighter">SmallBiz AI</span>
          </div>
          <button 
            onClick={handleLogin}
            className="text-sm font-bold text-slate-600 hover:text-slate-900 transition-colors"
          >
            Sign In
          </button>
        </nav>

        {/* Hero Section */}
        <section className="px-6 pt-12 pb-24 max-w-7xl mx-auto flex flex-col items-center text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-white border border-slate-200 rounded-full mb-8 shadow-sm">
              <span className="flex h-2 w-2 rounded-full bg-blue-600 animate-pulse" />
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Now available for Instagram & WhatsApp Sellers</span>
            </div>
            
            <h1 className="text-5xl md:text-7xl font-black text-slate-900 mb-6 tracking-tighter max-w-4xl leading-[0.95]">
              Run your business <br/> <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">at the speed of AI.</span>
            </h1>
            
            <p className="text-lg md:text-xl text-slate-500 mb-10 max-w-2xl mx-auto leading-relaxed font-medium">
              Turn chaotic WhatsApp messages into structured orders, track your stock automatically, and watch your profits grow with the world's simplest AI operations dashboard.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <button
                onClick={handleLogin}
                className="w-full sm:w-auto py-5 px-10 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-bold tracking-tight transition-all flex items-center justify-center gap-3 shadow-2xl text-lg group"
              >
                <LogIn className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                Start My Free Trial
              </button>
              <p className="text-sm text-slate-400 font-medium italic">No credit card required</p>
            </div>
          </motion.div>

          {/* Social Proof / Features */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.4, duration: 0.8 }}
            className="mt-24 grid grid-cols-1 md:grid-cols-3 gap-8 w-full"
          >
            {[
              { 
                icon: MessageSquare, 
                title: "AI Order Parsing", 
                desc: "Paste WhatsApp chats and we'll extract items, quantities, and customer details instantly.",
                color: "text-blue-600",
                bg: "bg-blue-50"
              },
              { 
                icon: Package, 
                title: "Smart Inventory", 
                desc: "Real-time stock tracking with low-stock alerts. Never run out of your best-selling items again.",
                color: "text-emerald-600",
                bg: "bg-emerald-50"
              },
              { 
                icon: BarChart3, 
                title: "Profit Analytics", 
                desc: "Automatic profit calculation (Revenue - Cost). See your growth every day without spreadsheets.",
                color: "text-violet-600",
                bg: "bg-violet-50"
              }
            ].map((feature, i) => (
              <div key={i} className="bg-white p-8 rounded-3xl border border-slate-100 shadow-xl shadow-slate-200/50 text-left hover:border-blue-200 transition-colors">
                <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center mb-6", feature.bg)}>
                  <feature.icon className={cn("w-6 h-6", feature.color)} />
                </div>
                <h3 className="font-bold text-xl text-slate-900 mb-3">{feature.title}</h3>
                <p className="text-slate-500 text-sm leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </motion.div>
        </section>

        <footer className="mt-20 py-10 border-t border-slate-200 bg-white">
          <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-blue-600 fill-blue-600" />
              <span className="font-bold text-slate-900">SmallBiz AI</span>
            </div>
            <p className="text-sm text-slate-400">© 2026 SmallBiz AI Operations. All rights reserved.</p>
          </div>
        </footer>
      </div>
    );
  }

  return (
    <Layout 
      currentView={currentView} 
      onViewChange={setCurrentView} 
      profile={profile}
      onLogout={handleLogout}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={currentView}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.2 }}
          className="p-6 lg:p-8"
        >
          {currentView === 'dashboard' && <Dashboard user={user} profile={profile} />}
          {currentView === 'orders' && <Orders user={user} profile={profile} />}
          {currentView === 'inventory' && <Inventory user={user} profile={profile} />}
          {currentView === 'analytics' && <Analytics user={user} profile={profile} />}
        </motion.div>
      </AnimatePresence>
    </Layout>
  );
}
