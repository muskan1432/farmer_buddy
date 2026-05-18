import React, { useState, useEffect } from 'react';
import { 
  Package, 
  User, 
  Phone, 
  Calendar, 
  CheckCircle, 
  Truck, 
  XCircle, 
  Loader2,
  MapPin,
  Clock,
  Star,
  Quote
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import API from '../../api';
import T from '../../components/T';
import { useTranslationContext } from '../../context/TranslationContext';


const OrderManagement = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(null);
  const { translate, currentLanguage, languageVersion } = useTranslationContext();
  const [displayOrders, setDisplayOrders] = useState([]);

  const fetchOrders = async () => {
    try {
      const { data } = await API.get('/orders/farmer');
      setOrders(data);
    } catch (err) {
      console.error('Error fetching farmer orders:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  useEffect(() => {
    const translateOrders = async () => {
      if (currentLanguage === 'en') {
        setDisplayOrders(orders);
        return;
      }
      const translated = await Promise.all(orders.map(async (o) => ({
        ...o,
        displayProductName: await translate(o.product_name),
        displayConsumerName: await translate(o.consumer_name),
        displayConsumerArea: await translate(o.consumer_area),
        displayStatus: await translate(o.status),
      })));
      setDisplayOrders(translated);
    };
    translateOrders();
  }, [orders, currentLanguage, languageVersion, translate]);

  const updateOrderStatus = async (orderId, status) => {
    setUpdating(orderId);
    try {
      await API.put(`/orders/${orderId}/status`, { status });
      setOrders(orders.map(o => o.id === orderId ? { ...o, status } : o));
    } catch (err) {
      console.error('Error updating status:', err);
      alert('Failed to update status');
    } finally {
      setUpdating(null);
    }
  };

  const statusColors = {
    'Placed': 'bg-blue-500/10 text-blue-500 border-blue-500/20',
    'Confirmed': 'bg-purple-500/10 text-purple-500 border-purple-500/20',
    'Dispatched': 'bg-amber-500/10 text-amber-500 border-amber-500/20',
    'Delivered': 'bg-primary/10 text-primary border-primary/20',
    'Cancelled': 'bg-red-500/10 text-red-500 border-red-500/20'
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-gray-500 gap-4">
        <Loader2 className="animate-spin text-primary" size={40} />
        <p><T>Loading incoming orders...</T></p>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white"><T>Order Management</T></h1>
          <p className="text-gray-400 mt-1"><T>Manage and track your incoming harvest requests.</T></p>
        </div>
        <div className="bg-dark-secondary px-6 py-3 rounded-2xl border border-white/5 flex items-center gap-4">
          <div className="text-center">
            <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest"><T>Active</T></p>
            <p className="text-xl font-bold text-white">{orders.filter(o => o.status !== 'Delivered' && o.status !== 'Cancelled').length}</p>
          </div>
          <div className="w-px h-8 bg-white/5"></div>
          <div className="text-center">
            <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest"><T>Completed</T></p>
            <p className="text-xl font-bold text-primary">{orders.filter(o => o.status === 'Delivered').length}</p>
          </div>
        </div>
      </header>

      {orders.length === 0 ? (
        <div className="card-dark border-dashed border-2 border-white/10 flex flex-col items-center justify-center py-20 text-center">
          <Package className="text-gray-700 w-16 h-16 mb-4" />
          <h3 className="text-xl font-bold text-white"><T>No orders yet</T></h3>
          <p className="text-gray-400 mt-2 max-w-xs mx-auto">
            <T>Your products are live! Once consumers place orders, they will appear here.</T>
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <AnimatePresence>
            {displayOrders.map((order, idx) => (
              <motion.div 
                key={order.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                className="card-dark flex flex-col green-glow border-t-2 border-primary/20"
              >
                <div className="flex justify-between items-start mb-6">
                  <div className="flex items-center gap-3">
                    <div className="bg-primary/20 p-2 rounded-lg text-primary">
                      <Clock size={18} />
                    </div>
                    <div>
                      <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest"><T>Received</T></p>
                      <p className="text-sm font-bold text-white">{new Date(order.created_at).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className="flex gap-2 items-center">
                    {order.payment_status === 'completed' && (
                      <span className="bg-green-500/20 text-green-500 text-[10px] font-bold px-2 py-1 rounded uppercase flex items-center gap-1 border border-green-500/20">
                        <CheckCircle size={10} /> <T>Payment Received</T>
                      </span>
                    )}
                    <span className={`px-4 py-1.5 rounded-xl text-xs font-bold border ${statusColors[order.status]}`}>
                      <T>{order.displayStatus || order.status}</T>
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                  <div className="space-y-4">
                    <div className="flex items-start gap-3">
                      <div className="w-12 h-12 bg-dark-secondary rounded-xl overflow-hidden flex-shrink-0">
                        <img 
                          src={order.image_url || `https://images.unsplash.com/photo-1595841696662-508c04439275?q=80&w=200&auto=format&fit=crop`}
                          alt={order.product_name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div>
                        <h4 className="text-lg font-bold text-white leading-tight">{order.displayProductName || order.product_name}</h4>
                        <p className="text-primary font-bold"><T>Qty</T>: {order.quantity}</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white/5 p-4 rounded-xl space-y-3">
                    <div className="flex items-center gap-3 text-sm">
                      <User size={16} className="text-gray-500" />
                      <span className="text-gray-300 font-medium">{order.displayConsumerName || order.consumer_name}</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      <Phone size={16} className="text-gray-500" />
                      <span className="text-gray-300">{order.consumer_phone}</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      <MapPin size={16} className="text-gray-500" />
                      <span className="text-gray-300 text-xs">{order.displayConsumerArea || order.consumer_area}</span>
                    </div>
                  </div>
                </div>

                {/* Review Display */}
                {order.review_rating && (
                  <div className="mb-6 p-4 bg-primary/5 rounded-2xl border border-primary/10 relative overflow-hidden">
                    <Quote className="absolute -right-2 -bottom-2 text-primary/5 w-16 h-16 -rotate-12" />
                    <div className="flex justify-between items-center mb-2">
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map(s => (
                          <Star 
                            key={s} 
                            size={12} 
                            fill={s <= order.review_rating ? "#fbbf24" : "none"} 
                            className={s <= order.review_rating ? "text-amber-400" : "text-gray-600"} 
                          />
                        ))}
                      </div>
                      <span className="text-[10px] text-gray-500 font-bold uppercase tracking-widest"><T>Customer Review</T></span>
                    </div>
                    <p className="text-sm text-gray-300 italic">"{order.review_comment || <T>No comment provided</T>}"</p>
                  </div>
                )}

                <div className="mt-auto pt-6 border-t border-white/5">
                  <div className="grid grid-cols-2 gap-3">
                    {order.status === 'Placed' && (
                      <>
                        <button 
                          onClick={() => updateOrderStatus(order.id, 'Confirmed')}
                          disabled={updating === order.id}
                          className="btn-green flex items-center justify-center gap-2 py-3 text-sm font-bold"
                        >
                          {updating === order.id ? <Loader2 className="animate-spin" size={16} /> : <CheckCircle size={18} />}
                          <T>Accept Order</T>
                        </button>
                        <button 
                          onClick={() => updateOrderStatus(order.id, 'Cancelled')}
                          disabled={updating === order.id}
                          className="bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-all rounded-xl py-3 text-sm font-bold flex items-center justify-center gap-2"
                        >
                          <XCircle size={18} /> <T>Reject</T>
                        </button>
                      </>
                    )}
                    {order.status === 'Confirmed' && (
                      <button 
                        onClick={() => updateOrderStatus(order.id, 'Dispatched')}
                        disabled={updating === order.id}
                        className="col-span-2 btn-green flex items-center justify-center gap-2 py-3 font-bold"
                      >
                        {updating === order.id ? <Loader2 className="animate-spin" size={20} /> : <Truck size={20} />}
                        <T>Dispatch Harvest</T>
                      </button>
                    )}
                    {order.status === 'Dispatched' && (
                      <button 
                        onClick={() => updateOrderStatus(order.id, 'Delivered')}
                        disabled={updating === order.id}
                        className="col-span-2 btn-green flex items-center justify-center gap-2 py-3 font-bold"
                      >
                        {updating === order.id ? <Loader2 className="animate-spin" size={20} /> : <CheckCircle size={20} />}
                        <T>Mark as Delivered</T>
                      </button>
                    )}
                    {['Delivered', 'Cancelled'].includes(order.status) && (
                      <div className="col-span-2 text-center py-3 bg-white/5 rounded-xl text-gray-500 text-sm font-bold uppercase tracking-widest">
                        <T>Order</T> <T>{order.displayStatus || order.status}</T>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
};


export default OrderManagement;
