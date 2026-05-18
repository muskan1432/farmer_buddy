import React, { useState, useEffect } from 'react';
import { Search, Filter, ShoppingCart, Star, MapPin, Loader2, PackageX, Leaf, Package } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import API from '../../api';
import { useTranslation } from 'react-i18next';
import T from '../../components/T';
import { useTranslationContext } from '../../context/TranslationContext';


const Marketplace = () => {
  const { t, i18n } = useTranslation();
  const [products, setProducts] = useState([]);
  const [translatedProducts, setTranslatedProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cartCount, setCartCount] = useState(0);
  const [showToast, setShowToast] = useState(false);
  const navigate = useNavigate();
  const [filters, setFilters] = useState({
    category: '',
    minPrice: 0,
    maxPrice: 5000,
    search: ''
  });

  const { translate, languageVersion } = useTranslationContext();

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.category) params.append('category', filters.category);
      if (filters.minPrice) params.append('minPrice', filters.minPrice);
      if (filters.maxPrice) params.append('maxPrice', filters.maxPrice);
      if (filters.search) params.append('search', filters.search);

      const { data } = await API.get(`/products?${params.toString()}`);
      setProducts(data);
    } catch (error) {
      console.error('Error fetching products:', error);
    } finally {
      setLoading(false);
    }
  };

  const translateProducts = async (productList, lang) => {
    if (lang === 'en') return productList;
    return await Promise.all(productList.map(async (product) => ({
      ...product,
      displayName: await translate(product.name),
      displayCategory: await translate(product.category)
    })));
  };

  useEffect(() => {
    const updateTranslations = async () => {
      const translated = await translateProducts(products, i18n.language);
      setTranslatedProducts(translated);
    };
    updateTranslations();
  }, [products, i18n.language, languageVersion]);

  const fetchCartCount = async () => {
    try {
      const { data } = await API.get('/cart');
      setCartCount(data.length);
    } catch (error) {
      console.error('Error fetching cart:', error);
    }
  };

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchProducts();
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [filters]);

  useEffect(() => {
    fetchCartCount();
  }, []);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
  };

  const addToCart = async (product) => {
    try {
      await API.post('/cart', { product_id: product.id, quantity: 1 });
      fetchCartCount();
      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);
    } catch (error) {
      console.error('Error adding to cart:', error);
    }
  };

  return (
    <div className="flex flex-col lg:flex-row gap-8 p-4 md:p-8">
      {/* Toast Notification */}
      <AnimatePresence>
        {showToast && (
          <motion.div 
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-8 right-8 bg-primary text-white px-6 py-3 rounded-xl shadow-2xl z-50 flex items-center gap-2 font-bold"
          >
            <ShoppingCart size={20} />
            <T>Added to Cart!</T>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sidebar Filters */}
      <aside className="w-full lg:w-64 flex-shrink-0">
        <div className="card-dark sticky top-24">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-bold flex items-center gap-2">
              <Filter size={18} /> <T>Filters</T>
            </h3>
            <button 
              onClick={() => navigate('/cart')}
              className="relative p-2 bg-primary/10 text-primary rounded-lg hover:bg-primary hover:text-white transition-all"
            >
              <ShoppingCart size={20} />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-green-500 text-white text-[10px] font-bold w-4 h-4 flex items-center justify-center rounded-full border-2 border-dark">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
          
          <div className="space-y-6">
            <div>
              <label className="block text-sm text-gray-500 mb-2 font-medium"><T>Category</T></label>
              <select 
                name="category"
                className="input-dark w-full text-sm"
                value={filters.category}
                onChange={handleFilterChange}
              >
                <option value=""><T>All Categories</T></option>
                <option value="Grains"><T>Grains</T></option>
                <option value="Spices"><T>Spices</T></option>
                <option value="Fruits"><T>Fruits</T></option>
                <option value="Vegetables"><T>Vegetables</T></option>
                <option value="Dairy"><T>Dairy</T></option>
              </select>
            </div>

            <div>
              <label className="block text-sm text-gray-500 mb-2 font-medium">
                <T>Max Price</T>: ₹{filters.maxPrice}
              </label>
              <input 
                type="range" 
                name="maxPrice"
                className="w-full accent-primary cursor-pointer" 
                min="0" 
                max="5000" 
                step="50"
                value={filters.maxPrice}
                onChange={handleFilterChange}
              />
              <div className="flex justify-between text-xs text-gray-500 mt-2">
                <span>₹0</span>
                <span>₹5000+</span>
              </div>
            </div>

            <button 
              onClick={() => setFilters({ category: '', minPrice: 0, maxPrice: 5000, search: '' })}
              className="text-primary text-sm hover:underline font-medium"
            >
              <T>Reset Filters</T>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-grow">
        <div className="mb-8 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={20} />
          <input 
            type="text" 
            name="search"
            className="input-dark w-full pl-12 py-3" 
            placeholder={i18n.language === 'en' ? "Search fresh produce..." : t('consumer.searchPlaceholder')}
            value={filters.search}
            onChange={handleFilterChange}
          />
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-gray-500 gap-4">
            <Loader2 className="animate-spin text-primary" size={40} />
            <p className="font-medium"><T>Fetching fresh products...</T></p>
          </div>
        ) : products.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-gray-500 gap-4">
            <PackageX size={60} className="text-gray-700" />
            <div className="text-center">
              <h3 className="text-xl font-bold text-white mb-1"><T>No products found</T></h3>
              <p><T>Try adjusting your filters or search terms.</T></p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            <AnimatePresence>
              {translatedProducts.map((product, i) => (
                <motion.div 
                  key={product.id}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.2 }}
                  className="card-dark group h-full flex flex-col"
                >
                  <div className="aspect-video bg-dark-secondary rounded-lg mb-4 overflow-hidden relative flex items-center justify-center">
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-700 bg-dark-secondary">
                      <Leaf size={48} className="opacity-20 mb-2" />
                      <span className="text-[10px] font-bold uppercase tracking-widest opacity-20"><T>No Image</T></span>
                    </div>
                    <img 
                      src={product.image_url || `https://images.unsplash.com/photo-1500382017468-9049fed747ef?q=80&w=400&auto=format&fit=crop`} 
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500 z-10"
                      onError={(e) => { 
                        e.target.style.display = 'none';
                        const overlay = e.target.parentElement.querySelector('.absolute');
                        if (overlay) overlay.style.opacity = '1';
                      }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-dark/80 to-transparent"></div>
                    <div className="absolute bottom-3 left-3 flex gap-2">
                      <span className="bg-primary/20 backdrop-blur-md text-primary text-[10px] font-bold px-2 py-1 rounded uppercase tracking-wider">
                        {product.displayCategory || product.category}
                      </span>
                    </div>
                  </div>
                  
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="text-lg font-bold text-white group-hover:text-primary transition-colors">{product.displayName || product.name}</h4>
                    <div className="flex items-center gap-1 text-amber-400">
                      <Star size={14} fill="currentColor" />
                      <span className="text-sm font-bold">{parseFloat(product.avg_rating || 4.5).toFixed(1)}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-gray-500 text-sm mb-1">
                    <MapPin size={14} className="text-primary" />
                    <span>{product.area || <T>Direct from Farm</T>}</span>
                  </div>

                  {/* Live Stock Display */}
                  <div className="mb-4">
                    {(() => {
                      const remaining = parseFloat(product.quantity) - parseFloat(product.total_sold || 0);
                      const isLowStock = remaining <= (parseFloat(product.quantity) * 0.15);
                      return (
                        <p className={`text-xs font-bold flex items-center gap-1 ${isLowStock ? 'text-red-500 animate-pulse' : 'text-gray-400'}`}>
                          <Package className="w-3 h-3" />
                          {remaining.toLocaleString()} {product.unit || 'kg'} remaining
                          {isLowStock && <span className="uppercase text-[8px] bg-red-500/20 px-1 rounded ml-1">Low Stock</span>}
                        </p>
                      );
                    })()}
                  </div>

                  <div className="flex items-center justify-between mt-auto pt-4 border-t border-white/5">
                    <div>
                      <span className="text-2xl font-bold text-white">₹{product.price}</span>
                      <span className="text-gray-500 text-sm font-medium"> / <T>{product.unit}</T></span>
                    </div>
                    <button 
                      onClick={() => addToCart(product)}
                      className="bg-primary/10 text-primary hover:bg-primary hover:text-white p-3 rounded-xl transition-all shadow-lg shadow-primary/10"
                    >
                      <ShoppingCart size={20} />
                    </button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </main>
    </div>
  );
};


export default Marketplace;
