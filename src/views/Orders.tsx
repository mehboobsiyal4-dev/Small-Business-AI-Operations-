import React, { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { collection, addDoc, onSnapshot, query, where, orderBy, serverTimestamp, deleteDoc, doc, updateDoc, runTransaction, increment } from 'firebase/firestore';
import { Order, OrderStatus, UserProfile, InventoryItem } from '../types';
import { 
  Plus, 
  Search, 
  Filter, 
  MoreVertical, 
  Trash2, 
  CheckCircle2, 
  XCircle, 
  MessageSquare,
  Loader2,
  Package
} from 'lucide-react';
import { formatCurrency, cn } from '../lib/utils';
import { parseWhatsAppOrder } from '../lib/gemini';
import { motion, AnimatePresence } from 'motion/react';

interface OrdersProps {
  user: any;
  profile: UserProfile | null;
}

export function Orders({ user, profile }: OrdersProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isAiParsing, setIsAiParsing] = useState(false);
  const [waText, setWaText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | OrderStatus>('all');
  
  // New Order Form State
  const [newOrder, setNewOrder] = useState({
    customerName: '',
    customerPhone: '',
    items: [{ productName: '', quantity: 1, price: 0 }]
  });

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'orders'), 
      where('ownerId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribeOrders = onSnapshot(q, (snapshot) => {
      setOrders(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order)));
      setLoading(false);
    });

    const unsubscribeInv = onSnapshot(query(collection(db, 'products'), where('ownerId', '==', user.uid)), (snapshot) => {
      setInventory(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as InventoryItem)));
    });

    return () => {
      unsubscribeOrders();
      unsubscribeInv();
    };
  }, [user]);

  const handleAiParse = async () => {
    if (!waText.trim()) return;
    setIsAiParsing(true);
    try {
      const parsed = await parseWhatsAppOrder(waText);
      setNewOrder({
        customerName: parsed.customerName || '',
        customerPhone: parsed.customerPhone || '',
        items: parsed.items.map((item: any) => ({
          productName: item.productName,
          quantity: item.quantity,
          price: item.approxPrice || 0
        }))
      });
      setWaText('');
    } catch (err) {
      console.error("AI Parsing failed", err);
    } finally {
      setIsAiParsing(false);
    }
  };

  const handleAddOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const totalAmount = newOrder.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    // Calculate profit if items match inventory
    let totalCost = 0;
    const itemsWithProfit = newOrder.items.map(item => {
      const invItem = inventory.find(inv => inv.name.toLowerCase() === item.productName.toLowerCase());
      const cost = invItem ? invItem.costPrice * item.quantity : 0;
      totalCost += cost;
      return { ...item, productId: invItem?.id };
    });

    const orderData = {
      ...newOrder,
      items: itemsWithProfit,
      totalAmount,
      totalCost,
      profit: totalAmount - totalCost,
      status: 'pending' as OrderStatus,
      ownerId: user.uid,
      createdAt: serverTimestamp()
    };

    try {
      await addDoc(collection(db, 'orders'), orderData);
      setIsAddModalOpen(false);
      setNewOrder({
        customerName: '',
        customerPhone: '',
        items: [{ productName: '', quantity: 1, price: 0 }]
      });
    } catch (err) {
      console.error("Add order failed", err);
    }
  };

  const updateOrderStatus = async (id: string, status: OrderStatus) => {
    try {
      const order = orders.find(o => o.id === id);
      if (!order) return;

      // Only reduce stock if transitioning TO delivered
      const isMarkingAsDelivered = status === 'delivered' && order.status !== 'delivered';

      await runTransaction(db, async (transaction) => {
        const orderDoc = doc(db, 'orders', id);
        
        // Update order status
        transaction.update(orderDoc, { status });

        // Reduce stock if needed
        if (isMarkingAsDelivered) {
          for (const item of order.items) {
            if (item.productId) {
              const productRef = doc(db, 'products', item.productId);
              transaction.update(productRef, {
                currentStock: increment(-item.quantity)
              });
            }
          }
        }
      });
    } catch (err) {
      console.error("Update status failed", err);
    }
  };

  const deleteOrder = async (id: string) => {
    if (window.confirm("Are you sure you want to delete this order?")) {
      await deleteDoc(doc(db, 'orders', id));
    }
  };

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Orders</h1>
          <p className="text-slate-500">Manage and track your customer orders.</p>
        </div>
        <button 
          onClick={() => setIsAddModalOpen(true)}
          className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100"
        >
          <Plus className="w-5 h-5" />
          Create Order
        </button>
      </div>

      {/* Filters & Search */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 mb-6 flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input 
            type="text" 
            placeholder="Search customer, phone, or products..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 transition-all font-medium"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1 md:pb-0 scrollbar-hide">
          {['all', 'pending', 'delivered', 'cancelled'].map((status) => (
            <button
              key={status}
              onClick={() => setFilterStatus(status as any)}
              className={cn(
                "whitespace-nowrap px-4 py-2 rounded-xl text-xs font-bold border transition-all capitalize",
                filterStatus === status 
                  ? "bg-slate-900 border-slate-900 text-white shadow-md shadow-slate-200" 
                  : "bg-white border-slate-100 text-slate-500 hover:bg-slate-50"
              )}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Orders List */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        {/* Mobile Card View */}
        <div className="md:hidden divide-y divide-slate-100">
          {loading ? (
            <div className="p-12 text-center">
              <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto" />
            </div>
          ) : orders.filter(o => {
              const matchesSearch = o.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                o.customerPhone?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                o.items.some(item => item.productName.toLowerCase().includes(searchQuery.toLowerCase()));
              const matchesStatus = filterStatus === 'all' || o.status === filterStatus;
              return matchesSearch && matchesStatus;
          }).map((order) => (
            <div key={order.id} className="p-4 space-y-4">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm font-bold text-slate-900">{order.customerName}</p>
                  <p className="text-xs text-slate-400">{order.customerPhone || 'No phone'}</p>
                </div>
                <button 
                  onClick={() => deleteOrder(order.id)}
                  className="p-2 text-slate-300 hover:text-red-500"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
              
              <div className="space-y-1">
                {order.items.map((item, idx) => (
                  <p key={idx} className="text-xs text-slate-600 flex justify-between">
                    <span>{item.quantity}x {item.productName}</span>
                    <span>{formatCurrency(item.price * item.quantity)}</span>
                  </p>
                ))}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-50">
                <div className="space-y-0.5">
                  <p className="text-xs text-slate-400 font-medium uppercase tracking-wider">Total</p>
                  <p className="text-base font-bold text-slate-900">{formatCurrency(order.totalAmount)}</p>
                </div>
                <div className="flex items-center gap-2">
                  {order.status !== 'delivered' && (
                    <button 
                      onClick={() => updateOrderStatus(order.id, 'delivered')}
                      className="flex-1 bg-emerald-600 text-white text-xs font-bold px-3 py-2 rounded-xl flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-100"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Mark Delivered
                    </button>
                  )}
                  <select 
                    value={order.status}
                    onChange={(e) => updateOrderStatus(order.id, e.target.value as OrderStatus)}
                    className={cn(
                      "text-xs font-bold px-3 py-2 rounded-xl border outline-none",
                      order.status === 'delivered' ? "bg-emerald-50 text-emerald-700 border-emerald-100 w-full" :
                      order.status === 'pending' ? "bg-amber-50 text-amber-700 border-amber-100" :
                      "bg-rose-50 text-rose-700 border-rose-100"
                    )}
                  >
                    <option value="pending">Pending</option>
                    <option value="delivered">Delivered</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              </div>
            </div>
          ))}
          {!loading && orders.filter(o => {
              const matchesSearch = o.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                o.customerPhone?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                o.items.some(item => item.productName.toLowerCase().includes(searchQuery.toLowerCase()));
              const matchesStatus = filterStatus === 'all' || o.status === filterStatus;
              return matchesSearch && matchesStatus;
          }).length === 0 && (
            <div className="p-12 text-center text-slate-400 italic">No orders found matching your filters.</div>
          )}
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Customer</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Products</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Total</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Profit</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center">
                    <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto" />
                  </td>
                </tr>
              ) : orders.filter(o => {
                  const matchesSearch = o.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    o.customerPhone?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    o.items.some(item => item.productName.toLowerCase().includes(searchQuery.toLowerCase()));
                  const matchesStatus = filterStatus === 'all' || o.status === filterStatus;
                  return matchesSearch && matchesStatus;
              }).map((order) => (
                <tr key={order.id} className="hover:bg-slate-50/50 transition-all group">
                  <td className="px-6 py-4">
                    <p className="text-sm font-bold text-slate-900">{order.customerName}</p>
                    <p className="text-xs text-slate-400">{order.customerPhone || 'No phone provided'}</p>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col gap-0.5">
                      {order.items.map((item, idx) => (
                        <p key={idx} className="text-xs text-slate-600">
                          {item.quantity}x {item.productName}
                        </p>
                      ))}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-sm font-bold text-slate-900">{formatCurrency(order.totalAmount)}</p>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-sm font-medium text-emerald-600">{formatCurrency(order.profit)}</p>
                  </td>
                  <td className="px-6 py-4">
                    <select 
                      value={order.status}
                      onChange={(e) => updateOrderStatus(order.id, e.target.value as OrderStatus)}
                      className={cn(
                        "text-xs font-semibold px-3 py-1.5 rounded-full border outline-none cursor-pointer appearance-none",
                        order.status === 'delivered' ? "bg-emerald-50 text-emerald-700 border-emerald-100" :
                        order.status === 'pending' ? "bg-amber-50 text-amber-700 border-amber-100" :
                        "bg-rose-50 text-rose-700 border-rose-100"
                      )}
                    >
                      <option value="pending">Pending</option>
                      <option value="delivered">Delivered</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </td>
                  <td className="px-6 py-4 text-right flex items-center justify-end gap-2">
                    {order.status !== 'delivered' && (
                      <button 
                        onClick={() => updateOrderStatus(order.id, 'delivered')}
                        className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all flex items-center gap-1.5 text-xs font-bold"
                        title="Mark as Delivered"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Complete
                      </button>
                    )}
                    <button 
                      onClick={() => deleteOrder(order.id)}
                      className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Order Modal */}
      <AnimatePresence>
        {isAddModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAddModalOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-800">New Order</h2>
                <button onClick={() => setIsAddModalOpen(false)} className="p-2 hover:bg-slate-50 rounded-xl text-slate-400">
                  <XCircle className="w-6 h-6" />
                </button>
              </div>

              <div className="p-6 max-h-[70vh] overflow-y-auto space-y-6">
                {/* AI Parser Section */}
                <div className="p-4 bg-blue-50/50 rounded-2xl border border-blue-100">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                      <MessageSquare className="w-4 h-4 text-white" />
                    </div>
                    <p className="text-sm font-bold text-blue-900">AI Order Magic</p>
                  </div>
                  <textarea 
                    placeholder="Paste WhatsApp order message here... (e.g. 'John wants 2 burgers')"
                    value={waText}
                    onChange={(e) => setWaText(e.target.value)}
                    className="w-full p-3 bg-white border border-blue-100 rounded-xl text-sm min-h-[80px] focus:outline-none focus:ring-2 focus:ring-blue-200 transition-all"
                  />
                  <button 
                    onClick={handleAiParse}
                    disabled={isAiParsing || !waText.trim()}
                    className="mt-3 w-full py-2 bg-blue-600 text-white rounded-xl text-sm font-bold hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2 shadow-md shadow-blue-100"
                  >
                    {isAiParsing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                    Parse with AI
                  </button>
                </div>

                <form onSubmit={handleAddOrder} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Customer Name</label>
                      <input 
                        required
                        type="text" 
                        value={newOrder.customerName}
                        onChange={(e) => setNewOrder({...newOrder, customerName: e.target.value})}
                        className="w-full p-3 bg-slate-50 border border-slate-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-100"
                        placeholder="John Doe"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Phone Number</label>
                      <input 
                        type="text" 
                        value={newOrder.customerPhone}
                        onChange={(e) => setNewOrder({...newOrder, customerPhone: e.target.value})}
                        className="w-full p-3 bg-slate-50 border border-slate-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-100"
                        placeholder="+1 234 567 890"
                      />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Order Items</label>
                      <button 
                        type="button"
                        onClick={() => setNewOrder({...newOrder, items: [...newOrder.items, { productName: '', quantity: 1, price: 0 }]})}
                        className="text-xs font-bold text-blue-600 hover:underline"
                      >
                        + Add Item
                      </button>
                    </div>
                    
                    {newOrder.items.map((item, idx) => (
                      <div key={idx} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-4">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Item #{idx + 1}</span>
                          <button 
                            type="button"
                            onClick={() => {
                              const newItems = newOrder.items.filter((_, i) => i !== idx);
                              setNewOrder({...newOrder, items: newItems});
                            }}
                            className="p-1 text-slate-300 hover:text-red-500 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                          <div className="md:col-span-7 space-y-1">
                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Product Name</label>
                            <input 
                              placeholder="Search or type..."
                              list="inventory-list"
                              value={item.productName}
                              onChange={(e) => {
                                const newItems = [...newOrder.items];
                                newItems[idx].productName = e.target.value;
                                const inv = inventory.find(i => i.name === e.target.value);
                                if (inv) newItems[idx].price = inv.salePrice;
                                setNewOrder({...newOrder, items: newItems});
                              }}
                              className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-100"
                            />
                          </div>
                          <div className="md:col-span-2 space-y-1">
                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Qty</label>
                            <input 
                              type="number" 
                              min="1"
                              value={item.quantity}
                              onChange={(e) => {
                                const newItems = [...newOrder.items];
                                newItems[idx].quantity = parseInt(e.target.value);
                                setNewOrder({...newOrder, items: newItems});
                              }}
                              className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-100"
                            />
                          </div>
                          <div className="md:col-span-3 space-y-1">
                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Price</label>
                            <input 
                              type="number" 
                              placeholder="0.00"
                              value={item.price}
                              onChange={(e) => {
                                const newItems = [...newOrder.items];
                                newItems[idx].price = parseFloat(e.target.value);
                                setNewOrder({...newOrder, items: newItems});
                              }}
                              className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-100"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="p-4 bg-slate-900 rounded-2xl flex items-center justify-between text-white">
                    <span className="font-medium">Total Amount</span>
                    <span className="text-xl font-bold">
                      {formatCurrency(newOrder.items.reduce((sum, item) => sum + (item.price * item.quantity), 0))}
                    </span>
                  </div>

                  <button 
                    type="submit"
                    className="w-full py-4 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-xl shadow-blue-100"
                  >
                    Confirm Order
                  </button>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <datalist id="inventory-list">
        {inventory.map(item => <option key={item.id} value={item.name} />)}
      </datalist>
    </div>
  );
}
