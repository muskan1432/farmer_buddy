import React, { useState, useEffect } from 'react';
import { Package, Calendar, User, MapPin, Loader2, ArrowRight, RefreshCw, Star, CreditCard, CheckCircle, X } from 'lucide-react';
import { motion } from 'framer-motion';
import API from '../../api';
import StatusTimeline from '../../components/StatusTimeline';
import T from '../../components/T';
import { useTranslationContext } from '../../context/TranslationContext';


const MyOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { translate, currentLanguage, languageVersion } = useTranslationContext();
  const [displayOrders, setDisplayOrders] = useState([]);
  const [showPaymentModal, setShowPaymentModal] = useState(null); // stores order object
  const [showReviewModal, setShowReviewModal] = useState(null); // stores order object
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [processing, setProcessing] = useState(false);
  const [rating, setRating] = useState(0);
  const [reviewText, setReviewText] = useState('');

  const fetchOrders = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const { data } = await API.get('/orders/consumer');
      setOrders(data);
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchOrders(); // initial fetch
    const interval = setInterval(fetchOrders, 30000); // poll every 30s
    return () => clearInterval(interval); // cleanup
  }, []);

  useEffect(() => {
    const translateOrders = async () => {
      if (currentLanguage === 'en') {
        setDisplayOrders(orders);
        return;
      }

      const translated = await Promise.all(orders.map(async (order) => ({
        ...order,
        displayProductName: await translate(order.product_name),
        displayFarmerName: await translate(order.farmer_name),
        displayStatus: await translate(order.status)
      })));
      setDisplayOrders(translated);
    };

    translateOrders();
  }, [orders, currentLanguage, languageVersion, translate]);

  const getStatusColor = (status, paymentStatus, isReviewed) => {
    if (status === 'Delivered') {
      if (isReviewed) return 'bg-purple-500/10 text-purple-500 border-purple-500/20';
      if (paymentStatus === 'completed') return 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20';
      return 'bg-amber-500/10 text-amber-500 border-amber-500/20';
    }
    switch (status) {
      case 'Placed': return 'bg-gray-500/10 text-gray-500 border-gray-500/20';
      case 'Confirmed': return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
      case 'Dispatched': return 'bg-amber-500/10 text-amber-500 border-amber-500/20';
      case 'Cancelled': return 'bg-red-500/10 text-red-500 border-red-500/20';
      default: return 'bg-gray-500/10 text-gray-500 border-gray-500/20';
    }
  };

  const handlePayNow = async (order) => {
    try {
      const { data } = await API.get('/auth/payments');
      setPaymentMethods(data);
      setShowPaymentModal(order);
    } catch (err) { console.error(err); }
  };

  const confirmPayment = async () => {
    setProcessing(true);
    try {
      // Simulate processing
      await new Promise(r => setTimeout(r, 2000));
      await API.put(`/orders/${showPaymentModal.id}/payment`);
      const orderToReview = { ...showPaymentModal };
      setShowPaymentModal(null);
      setShowReviewModal(orderToReview);
      fetchOrders();
    } catch (err) { console.error(err); }
    finally { setProcessing(false); }
  };

  const submitReview = async () => {
    try {
      await API.post('/reviews', {
        order_id: showReviewModal.id,
        product_id: showReviewModal.product_id,
        rating,
        comment: reviewText
      });
      setShowReviewModal(null);
      setRating(0);
      setReviewText('');
      fetchOrders();
    } catch (err) { console.error(err); }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-gray-500 gap-4">
        <Loader2 className="animate-spin text-primary" size={40} />
        <p><T>Fetching your order history...</T></p>
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="text-center py-20">
        <div className="w-20 h-20 bg-dark-secondary rounded-full flex items-center justify-center mx-auto mb-6 text-gray-700">
          <Package size={40} />
        </div>
        <h3 className="text-2xl font-bold text-white mb-2"><T>No orders yet</T></h3>
        <p className="text-gray-400 mb-8"><T>Start shopping to see your orders here!</T></p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto py-8 px-4">
      <div className="flex justify-between items-center mb-10">
        <h1 className="text-3xl font-bold text-white flex items-center gap-3">
          <Package className="text-primary" /> <T>My Orders</T>
        </h1>
        <button 
          onClick={() => fetchOrders(true)}
          disabled={refreshing}
          className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 text-gray-300 rounded-lg transition-all border border-white/10"
        >
          <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
          {refreshing ? <T>Refreshing...</T> : <T>Refresh</T>}
        </button>
      </div>

      <div className="space-y-8">
        {displayOrders.map((order, idx) => (
          <motion.div 
            key={order.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
            className="card-dark overflow-hidden border border-white/5"
          >
            {/* Header */}
            <div className="bg-white/5 p-4 flex flex-wrap justify-between items-center gap-4 border-b border-white/5">
              <div className="flex items-center gap-4">
                <div className="bg-primary/20 text-primary p-2 rounded-lg">
                  <Package size={20} />
                </div>
                <div>
                  <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider"><T>Order ID</T></p>
                  <p className="text-sm font-bold text-white">#SA-{order.id}</p>
                </div>
              </div>

              <div className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border ${getStatusColor(order.status, order.payment_status, !!order.review_rating)}`}>
                {order.status === 'Delivered' ? (
                  order.review_rating ? <T>Paid & Reviewed</T> :
                  order.payment_status === 'completed' ? <T>Paid & Delivered</T> :
                  <T>Payment Pending</T>
                ) : <T>{order.status}</T>}
              </div>

              <div className="flex gap-8">
                <div>
                  <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider text-right"><T>Order Date</T></p>
                  <div className="flex items-center gap-2 text-sm text-gray-300">
                    <Calendar size={14} />
                    {new Date(order.created_at).toLocaleDateString()}
                  </div>
                </div>
                <div>
                  <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider text-right"><T>Total</T></p>
                  <p className="text-lg font-bold text-primary">₹{order.price * order.quantity}</p>
                </div>
              </div>
            </div>

            {/* Content */}
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-4">
                <div className="flex gap-4">
                  <div className="w-16 h-16 bg-dark-secondary rounded-xl overflow-hidden flex-shrink-0">
                    <img 
                      src={order.image_url || `https://source.unsplash.com/featured/200x200?crop`} 
                      alt={order.product_name}
                      className="w-full h-full object-cover"
                      onError={(e) => { 
                        if (!e.target.src.includes('leaf')) {
                          e.target.src = 'https://images.unsplash.com/photo-1595841696662-508c04439275?q=80&w=200&auto=format&fit=crop';
                        }
                      }}
                    />
                  </div>
                  <div>
                    <h4 className="text-xl font-bold text-white">{order.displayProductName || order.product_name}</h4>
                    <p className="text-gray-500"><T>Quantity</T>: {order.quantity} <T>{order.unit}</T></p>
                  </div>
                </div>

                <div className="pt-4 space-y-2 border-t border-white/5">
                  <div className="flex items-center gap-2 text-sm text-gray-400">
                    <User size={14} className="text-primary" />
                    <span className="font-medium text-gray-300"><T>Farmer</T>:</span> {order.displayFarmerName || order.farmer_name}
                  </div>
                </div>
              </div>

              <div className="bg-black/20 p-4 rounded-2xl border border-white/5 flex flex-col">
                <p className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-4"><T>Track Order</T></p>
                <div className="flex-grow">
                  <StatusTimeline 
                    currentStatus={order.status} 
                    logs={order.status_timeline} 
                  />
                </div>
                
                {order.status === 'Delivered' && order.payment_status === 'pending' && (
                  <button 
                    onClick={() => handlePayNow(order)}
                    className="mt-6 w-full btn-green py-3 font-bold flex items-center justify-center gap-2"
                  >
                    <CreditCard size={18} /> <T>Pay Now</T>
                  </button>
                )}
                
                {order.payment_status === 'completed' && !order.review_rating && (
                   <button 
                    onClick={() => setShowReviewModal(order)}
                    className="mt-6 w-full bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20 py-3 font-bold rounded-xl transition-all"
                  >
                    <Star size={18} className="inline mr-2" /> <T>Write Review</T>
                  </button>
                )}

                {order.review_rating && (
                  <div className="mt-6 p-4 bg-white/5 border border-white/10 rounded-xl">
                    <div className="flex items-center gap-1 mb-2">
                      {[1, 2, 3, 4, 5].map(star => (
                        <Star 
                          key={star} 
                          size={14} 
                          fill={star <= order.review_rating ? "#fbbf24" : "none"} 
                          className={star <= order.review_rating ? "text-amber-400" : "text-gray-600"} 
                        />
                      ))}
                    </div>
                    {order.review_comment && <p className="text-sm text-gray-400 italic">"{order.review_comment}"</p>}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Payment Modal */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="card-dark max-w-md w-full p-8 space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold text-white"><T>Complete Payment</T></h3>
              <button onClick={() => setShowPaymentModal(null)}><X className="text-gray-500 hover:text-white" /></button>
            </div>
            
            <div className="space-y-4">
              <p className="text-sm text-gray-400"><T>Select a payment method to pay</T> <span className="text-primary font-bold">₹{showPaymentModal.price * showPaymentModal.quantity}</span></p>
              
              <div className="space-y-2">
                {paymentMethods.length === 0 ? (
                  <p className="text-xs text-red-400"><T>No payment methods found. Please add one in profile.</T></p>
                ) : (
                  paymentMethods.map(m => {
                    const details = typeof m.details === 'string' ? JSON.parse(m.details) : m.details;
                    return (
                      <label key={m.id} className="flex items-center gap-4 p-4 bg-white/5 border border-white/10 rounded-xl cursor-pointer hover:border-primary/50 transition-all">
                        <input type="radio" name="payment" defaultChecked={m.is_default} className="w-4 h-4 accent-primary" />
                        <div className="flex-grow">
                          <p className="text-sm font-bold text-white uppercase">{m.type}</p>
                          <p className="text-xs text-gray-500">{m.type === 'upi' ? details.upi : details.bank_name}</p>
                        </div>
                        {m.is_default && <span className="text-[8px] bg-primary/20 text-primary px-1.5 py-0.5 rounded uppercase font-bold">Def</span>}
                      </label>
                    );
                  })
                )}
              </div>
            </div>

            <button 
              disabled={paymentMethods.length === 0 || processing}
              onClick={confirmPayment}
              className="btn-green w-full py-4 font-bold flex items-center justify-center gap-2"
            >
              {processing ? <Loader2 className="animate-spin" /> : <T>Confirm Payment</T>}
            </button>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {showReviewModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="card-dark max-w-md w-full p-8 space-y-6 text-center">
            <h3 className="text-2xl font-bold text-white"><T>Rate your harvest</T></h3>
            <p className="text-gray-400 text-sm"><T>How was the quality of</T> <span className="text-white font-bold">{showReviewModal.product_name}</span>?</p>
            
            <div className="flex justify-center gap-2 py-4">
              {[1, 2, 3, 4, 5].map(star => (
                <button 
                  key={star} 
                  onClick={() => setRating(star)}
                  className="transition-transform hover:scale-110"
                >
                  <Star 
                    size={32} 
                    fill={star <= rating ? "#fbbf24" : "none"} 
                    className={star <= rating ? "text-amber-400" : "text-gray-600"} 
                  />
                </button>
              ))}
            </div>

            <textarea 
              className="input-dark w-full h-32 resize-none"
              placeholder="Write your review here..."
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
            />

            <div className="flex gap-4">
              <button onClick={() => setShowReviewModal(null)} className="flex-1 py-3 text-gray-500 font-bold hover:text-white transition-colors"><T>Skip</T></button>
              <button 
                disabled={rating === 0}
                onClick={submitReview}
                className="flex-[2] btn-green py-3 font-bold disabled:opacity-50"
              >
                <T>Submit Review</T>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};


export default MyOrders;
