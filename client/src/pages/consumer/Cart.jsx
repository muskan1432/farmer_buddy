import React, { useState, useEffect } from 'react';
import { ShoppingCart, Trash2, Plus, Minus, ArrowLeft, CreditCard, Loader2, Bookmark, Leaf } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import API from '../../api';
import T from '../../components/T';
import { useTranslationContext } from '../../context/TranslationContext';


const Cart = () => {
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const navigate = useNavigate();
  const { translate, currentLanguage, languageVersion } = useTranslationContext();
  const [displayItems, setDisplayItems] = useState([]);

  useEffect(() => {
    const translateItems = async () => {
      if (currentLanguage === 'en') {
        setDisplayItems(cartItems);
        return;
      }

      const translated = await Promise.all(cartItems.map(async (item) => ({
        ...item,
        displayName: await translate(item.name)
      })));
      setDisplayItems(translated);
    };

    translateItems();
  }, [cartItems, currentLanguage, languageVersion, translate]);


  const fetchCart = async () => {
    try {
      const { data } = await API.get('/cart');
      setCartItems(data);
    } catch (error) {
      console.error('Error fetching cart:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCart();
  }, []);

  const updateQuantity = async (id, newQuantity) => {
    try {
      await API.put(`/cart/${id}`, { quantity: newQuantity });
      fetchCart();
    } catch (error) {
      console.error('Error updating quantity:', error);
    }
  };

  const removeItem = async (id) => {
    try {
      await API.delete(`/cart/${id}`);
      fetchCart();
    } catch (error) {
      console.error('Error removing item:', error);
    }
  };

  const saveForLater = async (id) => {
    try {
      await API.put(`/cart/${id}/save`);
      fetchCart();
    } catch (error) {
      console.error('Error saving for later:', error);
    }
  };

  const moveToCart = async (id) => {
    try {
      await API.put(`/cart/${id}/move-to-cart`);
      fetchCart();
    } catch (error) {
      console.error('Error moving to cart:', error);
    }
  };

  const placeOrder = async () => {
    setProcessing(true);
    try {
      const activeItems = cartItems.filter(item => !item.saved_for_later);
      const orderItems = activeItems.map(item => ({
        product_id: item.product_id,
        quantity: item.quantity
      }));
      await API.post('/orders', { items: orderItems });
      
      // Update local state to only keep saved items
      setCartItems(prev => prev.filter(item => item.saved_for_later));
      
      navigate('/my-orders');
    } catch (error) {
      console.error('Error placing order:', error);
      alert('Failed to place order. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  const activeItems = displayItems.filter(item => !item.saved_for_later);
  const savedItems = displayItems.filter(item => item.saved_for_later);
  const grandTotal = activeItems.reduce((acc, item) => acc + (item.price * item.quantity), 0);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-gray-500 gap-4">
        <Loader2 className="animate-spin text-primary" size={40} />
        <p><T>Loading your cart...</T></p>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-8">
        <div className="w-24 h-24 bg-dark-secondary rounded-full flex items-center justify-center mb-6 text-gray-700">
          <ShoppingCart size={48} />
        </div>
        <h2 className="text-2xl font-bold text-white mb-2"><T>Your cart is empty</T></h2>
        <p className="text-gray-400 mb-8 max-w-md"><T>Looks like you haven't added anything to your cart yet. Explore the marketplace for fresh farm products!</T></p>
        <Link to="/marketplace" className="btn-green flex items-center gap-2 px-8 py-3">
          <ArrowLeft size={20} />
          <T>Back to Marketplace</T>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto py-8 px-4">
      <div className="flex items-center gap-4 mb-10">
        <Link to="/marketplace" className="p-2 hover:bg-white/5 rounded-lg transition-all text-gray-400 hover:text-white">
          <ArrowLeft size={24} />
        </Link>
        <h1 className="text-3xl font-bold text-white"><T>Your Shopping Cart</T></h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Cart Items List */}
        <div className="lg:col-span-2 space-y-8">
          {/* Active Cart Items */}
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-white flex items-center gap-2 mb-4">
              <ShoppingCart size={20} className="text-primary" />
              <T>Active Items</T> ({activeItems.length})
            </h2>
            <AnimatePresence>
              {activeItems.length === 0 ? (
                <p className="text-gray-500 py-4 italic"><T>No active items in cart.</T></p>
              ) : (
                activeItems.map((item) => (
                  <motion.div 
                    key={item.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    className="card-dark flex flex-col sm:flex-row items-center gap-6 p-4"
                  >
                    <div className="w-20 h-20 bg-dark-secondary rounded-xl flex-shrink-0 overflow-hidden flex items-center justify-center">
                       <img 
                          src={item.image_url || `https://source.unsplash.com/featured/200x200?${item.name.replace(/ /g, ',')}`} 
                          alt={item.name}
                          className="w-full h-full object-cover"
                          onError={(e) => { 
                            if (!e.target.src.includes('leaf')) {
                              e.target.src = 'https://images.unsplash.com/photo-1595841696662-508c04439275?q=80&w=200&auto=format&fit=crop';
                            }
                          }}
                        />
                    </div>
                    
                    <div className="flex-grow text-center sm:text-left">
                      <h4 className="text-lg font-bold text-white mb-1">{item.displayName || item.name}</h4>
                      <p className="text-primary font-bold">₹{item.price} <span className="text-gray-500 text-xs font-medium">/ <T>{item.unit}</T></span></p>
                    </div>
    
                    <div className="flex items-center gap-4 bg-dark-secondary p-2 rounded-xl">
                      <button 
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        className="p-1 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white transition-all"
                      >
                        <Minus size={16} />
                      </button>
                      <span className="w-8 text-center font-bold text-white">{item.quantity}</span>
                      <button 
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        className="p-1 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white transition-all"
                      >
                        <Plus size={16} />
                      </button>
                    </div>
    
                    <div className="text-right min-w-[80px]">
                      <p className="text-xl font-bold text-white">₹{item.price * item.quantity}</p>
                    </div>
    
                    <div className="flex flex-col gap-2">
                      <button 
                        onClick={() => saveForLater(item.id)}
                        className="text-xs font-bold text-primary hover:text-white flex items-center gap-1 transition-colors"
                      >
                        <Bookmark size={14} /> <T>Save for Later</T>
                      </button>
                      <button 
                        onClick={() => removeItem(item.id)}
                        className="text-xs font-bold text-gray-500 hover:text-red-500 flex items-center gap-1 transition-colors"
                      >
                        <Trash2 size={14} /> <T>Remove</T>
                      </button>
                    </div>
                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </div>

          {/* Saved for Later Items */}
          <div className="space-y-4 pt-10 border-t border-white/5">
            <h2 className="text-xl font-bold text-white flex items-center gap-2 mb-4">
              <Bookmark size={20} className="text-amber-500" />
              <T>Saved for Later</T> ({savedItems.length})
            </h2>
            <AnimatePresence>
              {savedItems.length === 0 ? (
                <p className="text-gray-500 py-4 italic"><T>No items saved for later.</T></p>
              ) : (
                savedItems.map((item) => (
                  <motion.div 
                    key={item.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    className="card-dark flex flex-col sm:flex-row items-center gap-6 p-4 border-dashed border-white/10 opacity-80 hover:opacity-100 transition-opacity"
                  >
                    <div className="w-20 h-20 bg-dark-secondary rounded-xl flex-shrink-0 overflow-hidden flex items-center justify-center grayscale">
                       {item.image_url ? (
                         <img 
                            src={item.image_url}
                            alt={item.name}
                            className="w-full h-full object-cover"
                          />
                       ) : (
                         <Leaf size={24} className="text-primary/30" />
                       )}
                    </div>
                    
                    <div className="flex-grow text-center sm:text-left">
                      <h4 className="text-lg font-bold text-white mb-1">{item.displayName || item.name}</h4>
                      <p className="text-gray-500 font-bold">₹{item.price} <span className="text-gray-600 text-xs font-medium">/ <T>{item.unit}</T></span></p>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-4 items-center">
                      <button 
                        onClick={() => moveToCart(item.id)}
                        className="px-4 py-2 bg-primary/10 text-primary rounded-xl hover:bg-primary hover:text-white transition-all text-sm font-bold"
                      >
                        <T>Move to Cart</T>
                      </button>
                      <button 
                        onClick={() => removeItem(item.id)}
                        className="p-2 text-gray-500 hover:text-red-500 transition-all"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Order Summary */}
        <div className="lg:col-span-1">
          <div className="card-dark sticky top-24 border-primary/20 bg-primary/5">
            <h3 className="text-xl font-bold mb-6 text-white"><T>Order Summary</T></h3>
            
            <div className="space-y-4 mb-8">
              <div className="flex justify-between text-gray-400">
                <span><T>Subtotal</T></span>
                <span className="text-white font-medium">₹{grandTotal}</span>
              </div>
              <div className="flex justify-between text-gray-400">
                <span><T>Delivery Fee</T></span>
                <span className="text-green-500 font-medium"><T>FREE</T></span>
              </div>
              <div className="pt-4 border-t border-white/10 flex justify-between">
                <span className="text-lg font-bold text-white"><T>Grand Total</T></span>
                <span className="text-2xl font-bold text-primary">₹{grandTotal}</span>
              </div>
            </div>

            <button 
              onClick={placeOrder}
              disabled={processing}
              className="btn-green w-full py-4 flex items-center justify-center gap-3 font-bold text-lg shadow-lg shadow-primary/20"
            >
              {processing ? (
                <Loader2 className="animate-spin" size={24} />
              ) : (
                <>
                  <CreditCard size={24} />
                  <T>Place Order</T>
                </>
              )}
            </button>
            
            <p className="text-center text-[10px] text-gray-500 mt-4 uppercase tracking-widest font-bold">
              <T>Secure checkout via Smart Agro Direct Pay</T>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};


export default Cart;
