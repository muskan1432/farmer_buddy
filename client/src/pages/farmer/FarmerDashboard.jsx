import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Package, ShoppingCart, TrendingUp, AlertTriangle, Leaf, Loader2, TrendingDown, RefreshCw, DollarSign } from 'lucide-react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import T from '../../components/T';
import { useTranslationContext } from '../../context/TranslationContext';
import API from '../../api';
import { getAcceptedRevenue, getDeliveredRevenue } from '../../utils/revenue';

const FarmerDashboard = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { translate, currentLanguage, languageVersion } = useTranslationContext();

  const [stats, setStats] = useState({
    totalProducts: 0, pendingOrders: 0,
    totalRevenue: 0, acceptedRevenue: 0, godownAlerts: 0
  });
  const [statsLoading, setStatsLoading] = useState(true);
  const [recentOrders, setRecentOrders]   = useState([]);
  const [displayOrders, setDisplayOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [priceTrends, setPriceTrends]     = useState([]);
  const [trendsLoading, setTrendsLoading] = useState(true);
  const [trendsRefreshKey, setTrendsRefreshKey] = useState(0);
  const [trendsCached, setTrendsCached]     = useState(false);

  // ── Fetch KPIs ───────────────────────────────────────────────────────────────
  useEffect(() => {
    const fetchStats = async () => {
      setStatsLoading(true);
      try {
        const [statsRes, ordersRes] = await Promise.all([
          API.get('/analytics/dashboard-stats'),
          API.get('/orders/farmer')
        ]);
        const s = statsRes.data;
        const allOrders = ordersRes.data || [];
        
        setStats({
          totalProducts:   s.total_products,
          pendingOrders:   s.pending_orders,
          totalRevenue:    getDeliveredRevenue(allOrders),
          acceptedRevenue: getAcceptedRevenue(allOrders),
          godownAlerts:    s.godown_alerts
        });
        setRecentOrders(allOrders.slice(0, 5));
      } catch (err) {
        console.error('Stats fetch error:', err);
      } finally {
        setStatsLoading(false);
        setOrdersLoading(false);
      }
    };
    fetchStats();
  }, [user?.id]);

  // ── AI Price Trends ───────────────────────────────────────────────────────────
  useEffect(() => {
    const fetchPriceTrends = async () => {
      if (trendsCached && trendsRefreshKey === 0) return; // Only cache on initial load if not manually refreshed
      setTrendsLoading(true);
      
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);

      try {
        const avgRes = await API.get('/analytics/category-averages');
        if (avgRes.data.length === 0) { 
          setPriceTrends([]); 
          return; 
        }

        const trendsRes = await fetch('http://localhost:5002/api/chat/price-trends', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ categories: avgRes.data, area: user?.area || 'India' }),
          signal: controller.signal
        });
        clearTimeout(timeoutId);
        const trendsData = await trendsRes.json();
        
        const trendsWithFallbacks = (trendsData.trends || []).map(t => {
          if (t.trend === 'N/A' || !t.reason || t.reason === 'AI analysis unavailable') {
            return applyTrendFallback(t);
          }
          return t;
        });

        setPriceTrends(trendsWithFallbacks);
        setTrendsCached(true);
      } catch (err) {
        console.error('Price trends error:', err);
        // Fallback logic
        try {
          const avgRes = await API.get('/analytics/category-averages');
          const fallbacks = avgRes.data.map(cat => applyTrendFallback({
            category: cat.category,
            avg_price: cat.avg_price,
            product_count: cat.product_count
          }));
          setPriceTrends(fallbacks);
        } catch (e) {
          setPriceTrends([]);
        }
      } finally {
        setTrendsLoading(false);
      }
    };

    const applyTrendFallback = (t) => {
      const category = (t.category || '').toLowerCase();
      let reason = "Prices depend on seasonal yield and procurement rates. Stay updated with MSP announcements.";
      
      if (category.includes('veg')) {
        reason = "Prices typically rise during monsoon due to supply disruptions. Monitor local mandi rates.";
      } else if (category.includes('fruit')) {
        reason = "Fruit prices follow harvest cycles. Peak supply usually lowers prices.";
      } else if (category.includes('flow')) {
        reason = "Flower demand peaks during festivals and weddings. Prices stable to rising in festive seasons.";
      }

      return {
        ...t,
        trend: t.trend && t.trend !== 'N/A' ? t.trend : "Stable",
        direction: t.direction || "up",
        reason: reason
      };
    };
    fetchPriceTrends();
  }, [user?.area, trendsRefreshKey]);

  // ── Translate orders ──────────────────────────────────────────────────────────
  useEffect(() => {
    const translateOrders = async () => {
      if (currentLanguage === 'en') { setDisplayOrders(recentOrders); return; }
      const translated = await Promise.all(recentOrders.map(async (o) => ({
        ...o,
        displayProduct: await translate(o.product_name || o.product),
      })));
      setDisplayOrders(translated);
    };
    translateOrders();
  }, [recentOrders, currentLanguage, languageVersion, translate]);

  const statusColors = {
    Placed:     'bg-amber-500/10 text-amber-500',
    Confirmed:  'bg-blue-500/10 text-blue-400',
    Dispatched: 'bg-yellow-500/10 text-yellow-400',
    Delivered:  'bg-green-500/10 text-green-400',
    Cancelled:  'bg-red-500/10 text-red-400',
  };

  const hasAlerts = !statsLoading && stats.godownAlerts > 0;

  // ── 6-card layout: Products | Pending | Accepted Rev | Delivered Rev | Alerts ─
  const statCards = [
    {
      name:    t('farmer.totalProducts'),
      value:   statsLoading ? '...' : stats.totalProducts,
      icon:    <Package className="text-blue-400" />,
      color:   'bg-blue-400/10',
      border:  'border-blue-400/40',
      onClick: () => navigate('/farmer/products'),
    },
    {
      name:    t('farmer.pendingOrders'),
      value:   statsLoading ? '...' : stats.pendingOrders,
      icon:    <ShoppingCart className="text-amber-400" />,
      color:   'bg-amber-400/10',
      border:  'border-amber-400/40',
      onClick: () => navigate('/farmer/orders'),
    },
    {
      name:    'Accepted Revenue',
      sub:     'Placed + Confirmed + Dispatched + Delivered',
      value:   statsLoading ? '...' : `₹${Number(stats.acceptedRevenue).toLocaleString('en-IN')}`,
      icon:    <DollarSign className="text-teal-400" />,
      color:   'bg-teal-400/10',
      border:  'border-teal-400/40',
      onClick: () => navigate('/farmer/orders'),
    },
    {
      name:    'Delivered Revenue',
      sub:     'Completed orders only',
      value:   statsLoading ? '...' : `₹${Number(stats.totalRevenue).toLocaleString('en-IN')}`,
      icon:    <TrendingUp className="text-primary" />,
      color:   'bg-primary/10',
      border:  'border-primary/40',
      onClick: () => navigate('/farmer/orders'),
    },
    {
      name:    t('farmer.godownAlerts'),
      value:   statsLoading ? '...' : stats.godownAlerts,
      icon:    <AlertTriangle className={hasAlerts ? 'text-red-400' : 'text-orange-400'} />,
      color:   hasAlerts ? 'bg-red-400/10' : 'bg-orange-400/10',
      border:  hasAlerts ? 'border-red-500' : 'border-primary',
      onClick: () => navigate('/farmer/godowns'),
      alert:   hasAlerts ? `⚠ ${stats.godownAlerts} godown${stats.godownAlerts > 1 ? 's' : ''} nearly full` : null,
    },
  ];

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-white">
          <T>{t('farmer.dashboardTitle', { name: user?.name })}</T>
        </h1>
        <p className="text-gray-400 mt-1"><T>{t('farmer.dashboardDesc')}</T></p>
      </header>

      {/* ── Stat Cards ─────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
        {statCards.map((card, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
            onClick={card.onClick}
            className={`card-dark border-l-4 ${card.border} cursor-pointer hover:scale-105 transition-all duration-200 select-none`}
          >
            <div className="flex justify-between items-start">
              <div className="min-w-0">
                <p className="text-gray-500 text-xs font-semibold mb-0.5 truncate"><T>{card.name}</T></p>
                {card.sub && <p className="text-gray-600 text-[10px] mb-1 leading-tight">{card.sub}</p>}
                <h3 className="text-xl font-bold text-white">{card.value}</h3>
              </div>
              <div className={`p-2.5 rounded-xl ${card.color} flex-shrink-0`}>{card.icon}</div>
            </div>
            {card.alert && (
              <p className="text-xs text-red-400 mt-2 font-semibold">{card.alert}</p>
            )}
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* ── Recent Orders ──────────────────────────────────────────────── */}
        <div className="lg:col-span-2 card-dark">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-bold"><T>{t('farmer.recentOrders')}</T></h3>
            <button onClick={() => navigate('/farmer/orders')} className="text-primary text-sm hover:underline">
              View All
            </button>
          </div>
          {ordersLoading ? (
            <div className="flex justify-center py-8"><Loader2 className="animate-spin text-primary" size={28} /></div>
          ) : displayOrders.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <Leaf className="text-primary w-10 h-10 mb-3 opacity-50" />
              <p className="text-gray-400 text-sm">No orders yet. Your incoming orders will appear here.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-white/5 text-gray-500 text-sm">
                    <th className="pb-4 font-medium"><T>{t('farmer.orderId')}</T></th>
                    <th className="pb-4 font-medium"><T>{t('farmer.product')}</T></th>
                    <th className="pb-4 font-medium"><T>{t('farmer.quantity')}</T></th>
                    <th className="pb-4 font-medium"><T>{t('farmer.status')}</T></th>
                    <th className="pb-4 font-medium"><T>{t('farmer.action')}</T></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {displayOrders.map((order) => (
                    <tr key={order.id} className="text-sm">
                      <td className="py-4 text-gray-300">#SA-{order.id}</td>
                      <td className="py-4 font-medium">{order.displayProduct || order.product_name || order.product}</td>
                      <td className="py-4">{order.quantity} {order.unit || 'kg'}</td>
                      <td className="py-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-bold ${statusColors[order.status] || 'bg-gray-500/10 text-gray-400'}`}>
                          {order.status}
                        </span>
                      </td>
                      <td className="py-4">
                        <button onClick={() => navigate('/farmer/orders')} className="text-primary hover:underline">
                          <T>{t('common.manage')}</T>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* ── AI Price Trends ─────────────────────────────────────────────── */}
        <div className="card-dark">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-bold"><T>{t('farmer.priceTrends')}</T></h3>
            <button
              onClick={() => setTrendsRefreshKey(k => k + 1)}
              className="text-gray-400 hover:text-primary transition-colors"
              title="Refresh trends"
            >
              <RefreshCw size={16} />
            </button>
          </div>
          {trendsLoading ? (
            <div className="flex flex-col items-center justify-center py-8 gap-3">
              <Loader2 className="animate-spin text-primary" size={28} />
              <p className="text-gray-500 text-xs text-center">AI is analyzing market prices...</p>
            </div>
          ) : priceTrends.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <TrendingUp className="text-primary w-10 h-10 mb-3 opacity-40" />
              <p className="text-gray-400 text-sm">Add products to see AI price trend analysis for your categories.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {priceTrends.map((trend, i) => (
                <div key={i} className="p-4 bg-dark-secondary rounded-xl border border-white/5">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm text-white font-medium capitalize">{trend.category}</span>
                    <span className={`text-sm font-bold flex items-center gap-1 ${trend.direction === 'up' ? 'text-primary' : 'text-red-400'}`}>
                      {trend.direction === 'up' ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                      {trend.trend}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mb-2">
                    Avg: ₹{trend.avg_price}/kg · {trend.product_count} listing{trend.product_count !== 1 ? 's' : ''}
                  </p>
                  {trend.reason && <p className="text-xs text-gray-400 italic">{trend.reason}</p>}
                  <div className="h-1.5 bg-dark rounded-full overflow-hidden mt-2">
                    <div
                      className={`h-full rounded-full ${trend.direction === 'up' ? 'bg-primary' : 'bg-red-400'}`}
                      style={{ width: `${Math.min(Math.abs(parseInt(trend.trend) || 0) * 4, 100)}%` }}
                    />
                  </div>
                </div>
              ))}
              {/* Fixed: navigate to /farmer/price-trends instead of /farmer/analytics */}
              <button
                onClick={() => navigate('/farmer/price-trends')}
                className="btn-green w-full py-2 mt-2 text-sm"
              >
                <T>{t('farmer.viewReport')}</T>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FarmerDashboard;
