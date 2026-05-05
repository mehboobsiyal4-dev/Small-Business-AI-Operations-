import React from 'react';
import { UserProfile } from '../types';
import { Lock, Crown, BarChart2, PieChart, TrendingUp } from 'lucide-react';
import { motion } from 'motion/react';

interface AnalyticsProps {
  user: any;
  profile: UserProfile | null;
}

export function Analytics({ user, profile }: AnalyticsProps) {
  const isPro = profile?.plan === 'pro';

  if (!isPro) {
    return (
      <div className="max-w-4xl mx-auto py-12 px-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-100"
        >
          <div className="bg-gradient-to-br from-blue-600 to-indigo-700 p-12 text-center text-white">
            <div className="w-20 h-20 bg-white/20 backdrop-blur-xl rounded-2xl flex items-center justify-center mx-auto mb-6">
              <Crown className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-3xl font-bold mb-4">Upgrade to Pro Analytics</h1>
            <p className="text-blue-100 max-w-md mx-auto text-lg">Unlock advanced business insights, top-selling product reports, and detailed sales conversion data.</p>
          </div>
          
          <div className="p-8 md:p-12 space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100">
                <BarChart2 className="w-8 h-8 text-blue-600 mb-4" />
                <h3 className="font-bold text-slate-900 mb-2">Deep Insights</h3>
                <p className="text-sm text-slate-500">Understand seasonal trends and customer buying patterns.</p>
              </div>
              <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100">
                <PieChart className="w-8 h-8 text-emerald-600 mb-4" />
                <h3 className="font-bold text-slate-900 mb-2">Profit Breakdown</h3>
                <p className="text-sm text-slate-500">See exactly where your money is coming from and going.</p>
              </div>
              <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100">
                <TrendingUp className="w-8 h-8 text-violet-600 mb-4" />
                <h3 className="font-bold text-slate-900 mb-2">Growth Tracking</h3>
                <p className="text-sm text-slate-500">Set goals and track your progress with smart projections.</p>
              </div>
            </div>

            <div className="text-center pt-4">
              <button className="px-8 py-4 bg-blue-600 text-white rounded-2xl font-bold text-lg hover:bg-blue-700 transition-all shadow-xl shadow-blue-100 flex items-center gap-3 mx-auto">
                <Crown className="w-6 h-6" />
                Get Pro for $19/mo
              </button>
              <p className="mt-4 text-slate-400 text-sm">30-day money-back guarantee. No questions asked.</p>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Advanced Analytics</h1>
        <p className="text-slate-500">Detailed performance metrics for your business.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Placeholder for real pro analytics */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm h-64 flex flex-col items-center justify-center text-slate-300 italic">
          <BarChart2 className="w-12 h-12 mb-2 opacity-20" />
          Top Selling Products Chart
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm h-64 flex flex-col items-center justify-center text-slate-300 italic">
          <PieChart className="w-12 h-12 mb-2 opacity-20" />
          Revenue by Category
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm h-64 flex flex-col items-center justify-center text-slate-300 italic">
          <TrendingUp className="w-12 h-12 mb-2 opacity-20" />
          Customer Lifetime Value
        </div>
      </div>
    </div>
  );
}
