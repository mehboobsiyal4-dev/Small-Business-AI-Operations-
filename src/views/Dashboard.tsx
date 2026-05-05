import React, { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { collection, query, where, getDocs, limit, orderBy } from 'firebase/firestore';
import { Order, InventoryItem, UserProfile } from '../types';
import { 
  TrendingUp, 
  ShoppingBag, 
  Package, 
  DollarSign, 
  AlertTriangle,
  ArrowRight,
  Plus
} from 'lucide-react';
import { formatCurrency, cn } from '../lib/utils';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  LineChart,
  Line
} from 'recharts';

interface DashboardProps {
  user: any;
  profile: UserProfile | null;
}

export function Dashboard({ user, profile }: DashboardProps) {
  const [stats, setStats] = useState({
    totalSales: 0,
    totalProfit: 0,
    orderCount: 0,
    lowStockCount: 0,
    recentOrders: [] as Order[],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      if (!user) return;
      
      try {
        const ordersRef = collection(db, 'orders');
        const ordersQuery = query(
          ordersRef, 
          where('ownerId', '==', user.uid),
          orderBy('createdAt', 'desc')
        );
        const orderSnap = await getDocs(ordersQuery);
        const orders = orderSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order));

        const productsRef = collection(db, 'products');
        const productsQuery = query(productsRef, where('ownerId', '==', user.uid));
        const productSnap = await getDocs(productsQuery);
        const products = productSnap.docs.map(doc => doc.data() as InventoryItem);

        const totalSales = orders.reduce((acc, curr) => acc + curr.totalAmount, 0);
        const totalProfit = orders.reduce((acc, curr) => acc + (curr.profit || 0), 0);
        const lowStock = products.filter(p => p.currentStock <= p.minStock).length;

        setStats({
          totalSales,
          totalProfit,
          orderCount: orders.length,
          lowStockCount: lowStock,
          recentOrders: orders.slice(0, 5)
        });
      } catch (err) {
        console.error("Dashboard data fetch failed", err);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [user]);

  const chartData = [
    { name: 'Mon', sales: 400, profit: 240 },
    { name: 'Tue', sales: 300, profit: 139 },
    { name: 'Wed', sales: 600, profit: 321 },
    { name: 'Thu', sales: 800, profit: 450 },
    { name: 'Fri', sales: 500, profit: 250 },
    { name: 'Sat', sales: 900, profit: 540 },
    { name: 'Sun', sales: 1100, profit: 700 },
  ];

  const StatCard = ({ title, value, icon: Icon, color, trend }: any) => (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500 mb-1">{title}</p>
          <h3 className="text-2xl font-bold text-slate-900">{value}</h3>
          {trend && (
            <p className="text-xs mt-2 text-green-600 flex items-center gap-1 font-medium">
              <TrendingUp className="w-3 h-3" />
              {trend} vs last week
            </p>
          )}
        </div>
        <div className={cn("p-3 rounded-xl", color)}>
          <Icon className="w-6 h-6 text-white" />
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900">Welcome Back!</h1>
          <p className="text-sm md:text-base text-slate-500">Here's what's happening with your business today.</p>
        </div>
        <div className="flex gap-2 sm:gap-3">
          <button className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-3 md:px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl text-sm font-medium hover:bg-slate-50 transition-all">
            Report
          </button>
          <button className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-3 md:px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700 transition-all shadow-lg shadow-blue-100">
            <Plus className="w-4 h-4" />
            New Order
          </button>
        </div>
      </header>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        <StatCard 
          title="Revenue" 
          value={formatCurrency(stats.totalSales)} 
          icon={DollarSign} 
          color="bg-blue-600" 
          trend="+12%"
        />
        <StatCard 
          title="Profit" 
          value={formatCurrency(stats.totalProfit)} 
          icon={TrendingUp} 
          color="bg-emerald-500" 
          trend="+8%"
        />
        <StatCard 
          title="Orders" 
          value={stats.orderCount.toString()} 
          icon={ShoppingBag} 
          color="bg-violet-500" 
          trend="+5%"
        />
        <StatCard 
          title="Low Stock" 
          value={stats.lowStockCount.toString()} 
          icon={AlertTriangle} 
          color={stats.lowStockCount > 0 ? "bg-amber-500" : "bg-slate-400"} 
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-slate-800 text-lg">Sales Performance</h3>
            <select className="text-xs border-slate-200 rounded-lg bg-slate-50 px-2 py-1 outline-none">
              <option>Last 7 Days</option>
              <option>Last 30 Days</option>
            </select>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                <Tooltip 
                  contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}}
                />
                <Bar dataKey="sales" fill="#2563eb" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-slate-800 text-lg">Profit Analytics</h3>
            <button className="text-blue-600 text-xs font-semibold hover:underline">View All</button>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                <Tooltip 
                  contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}}
                />
                <Line type="monotone" dataKey="profit" stroke="#10b981" strokeWidth={3} dot={{r: 4, fill: '#10b981'}} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="p-4 md:p-6 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-slate-800 text-lg">Recent Orders</h3>
          <button className="text-blue-600 text-sm font-semibold hover:underline flex items-center gap-1">
            See all
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Mobile View: Card List */}
        <div className="block md:hidden divide-y divide-slate-100">
          {stats.recentOrders.map((order) => (
            <div key={order.id} className="p-4 flex flex-col gap-3">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm font-bold text-slate-900">{order.customerName}</p>
                  <p className="text-xs text-slate-500">{order.customerPhone || 'No phone'}</p>
                </div>
                <span className={cn(
                  "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase",
                  order.status === 'delivered' ? "bg-emerald-50 text-emerald-700 border border-emerald-100" :
                  order.status === 'pending' ? "bg-amber-50 text-amber-700 border border-amber-100" :
                  "bg-rose-50 text-rose-700 border border-rose-100"
                )}>
                  {order.status}
                </span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500">{order.items.length} items</span>
                <span className="font-bold text-slate-900">{formatCurrency(order.totalAmount)}</span>
              </div>
            </div>
          ))}
          {stats.recentOrders.length === 0 && (
            <div className="p-12 text-center text-slate-400 italic">No orders yet.</div>
          )}
        </div>

        {/* Desktop View: Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Customer</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Items</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Amount</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stats.recentOrders.map((order) => (
                <tr key={order.id} className="hover:bg-slate-50 transition-all cursor-pointer">
                  <td className="px-6 py-4">
                    <p className="text-sm font-medium text-slate-900">{order.customerName}</p>
                    <p className="text-xs text-slate-500">{order.customerPhone || 'No phone'}</p>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm text-slate-600">{order.items.length} items</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm font-bold text-slate-900">{formatCurrency(order.totalAmount)}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "px-2.5 py-1 rounded-full text-xs font-medium border",
                      order.status === 'delivered' ? "bg-emerald-50 text-emerald-700 border-emerald-100" :
                      order.status === 'pending' ? "bg-amber-50 text-amber-700 border-amber-100" :
                      "bg-rose-50 text-rose-700 border-rose-100"
                    )}>
                      {order.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-500">
                    {order.createdAt?.toDate().toLocaleDateString() || 'Recently'}
                  </td>
                </tr>
              ))}
              {stats.recentOrders.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-400 italic">
                    No orders yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// No local cn needed, using shared one
