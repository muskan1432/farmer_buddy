import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { ShoppingBag, Heart, Star, Sparkles, ArrowRight, Loader2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import T from '../../components/T';
import { useTranslationContext } from '../../context/TranslationContext';
import API from '../../api';

const ConsumerDashboard = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { translate, currentLanguage, languageVersion } = useTranslationContext();

  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading]                 = useState(true);
  const [displayRecs, setDisplayRecs]         = useState([]);
  const [stats, setStats]                     = useState({ activeOrders: 0, cartItems: 0 });
  const [latestNotif, setLatestNotif]         = useState(null);
  const [notifLoading, setNotifLoading]       = useState(true);

  // ── Real stats ──────────────────────────────────────────────────────────────
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [ordersRes, cartRes] = await Promise.all([
          API.get('/orders/consumer'),
          API.get('/cart')
        ]);
        setStats({
          activeOrders: ordersRes.data.filter(
            o => o.status !== 'Delivered' && o.status !== 'Cancelled'
          ).length,
          cartItems: cartRes.data.length
        });
      } catch (err) {
        console.error('Stats fetch error:', err);
      }
    };
    fetchStats();
  }, []);

  // ── Latest notification from real API ──────────────────────────────────────
  useEffect(() => {
    if (!user?.id) return;
    const fetchLatestNotif = async () => {
      setNotifLoading(true);
      try {
        const res = await API.get(`/notifications/${user.id}`);
        const all = Array.isArray(res.data) ? res.data : [];
        if (all.length > 0) {
          // Sort newest first regardless of backend ordering
          const sorted = [...all].sort(
            (a, b) => new Date(b.created_at) - new Date(a.created_at)
          );
          setLatestNotif(sorted[0]);
        } else {
          setLatestNotif(null);
        }
      } catch (err) {
        console.error('Notification fetch error:', err);
        setLatestNotif(null);
      } finally {
        setNotifLoading(false);
      }
    };
    fetchLatestNotif();
  }, [user?.id]);

  // ── AI recommendations (mocked) ────────────────────────────────────────────
  useEffect(() => {
    const fetchRecommendations = async () => {
      try {
        await fetch(`http://localhost:5001/api/recommend/${user.id}`);
        setRecommendations([
          { id: 1, name: 'Organic Wheat',  price: 45,  unit: 'kg', rating: 4.8 },
          { id: 2, name: 'Chilli Powder',  price: 150, unit: 'kg', rating: 4.9 },
        ]);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchRecommendations();
  }, [user.id]);

  // ── Translate recs ──────────────────────────────────────────────────────────
  useEffect(() => {
    const translateRecs = async () => {
      if (currentLanguage === 'en') { setDisplayRecs(recommendations); return; }
      const translated = await Promise.all(recommendations.map(async (p) => ({
        ...p,
        displayName: await translate(p.name),
        displayUnit: await translate(p.unit)
      })));
      setDisplayRecs(translated);
    };
    translateRecs();
  }, [recommendations, currentLanguage, languageVersion, translate]);

  // ── Relative time helper ────────────────────────────────────────────────────
  const timeAgo = (dateStr) => {
    if (!dateStr) return '';
    const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
    if (diff < 60)    return 'just now';
    if (diff < 3600)  return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
  };

  return (
    <div className="space-y-12">
      {/* Welcome Banner */}
      <section className="relative h-64 rounded-3xl overflow-hidden flex items-center px-12 bg-primary/20 border border-primary/20">
        <div className="relative z-10 max-w-lg">
          <h1 className="text-4xl font-extrabold text-white mb-2">
            <T>{t('consumer.welcomeTitle', { name: user?.name })}</T>
          </h1>
          <p className="text-gray-300 text-lg mb-6">
            <T>{t('consumer.welcomeDesc', { area: user?.area })}</T>
          </p>
          <Link to="/marketplace" className="btn-green inline-flex items-center gap-2">
            <T>{t('consumer.exploreMarket')}</T> <ArrowRight size={18} />
          </Link>
        </div>
        <div className="absolute right-0 top-0 h-full w-1/2 bg-gradient-to-l from-primary/30 to-transparent flex items-center justify-center opacity-50">
          <Sparkles className="text-primary w-32 h-32 animate-pulse" />
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* ── Left column: Stats + Notification ─────────────────────────────── */}
        <div className="lg:col-span-1 space-y-6">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <ShoppingBag className="text-primary" /> <T>{t('consumer.myActivity')}</T>
          </h2>

          <div className="grid grid-cols-2 gap-4">
            <div className="card-dark p-6 text-center hover:border-primary/50 cursor-pointer" onClick={() => navigate('/my-orders')}>
              <p className="text-3xl font-bold text-white mb-1">{stats.activeOrders}</p>
              <p className="text-xs text-gray-500 uppercase font-bold tracking-widest">
                <T>{t('consumer.activeOrders')}</T>
              </p>
            </div>
            <div className="card-dark p-6 text-center hover:border-primary/50 cursor-pointer" onClick={() => navigate('/cart')}>
              <p className="text-3xl font-bold text-white mb-1">{stats.cartItems}</p>
              <p className="text-xs text-gray-500 uppercase font-bold tracking-widest">
                <T>{t('consumer.savedItems')}</T>
              </p>
            </div>
          </div>

          {/* Latest Notification — real API */}
          <div className="card-dark bg-dark-secondary/50 border-white/5">
            <h3 className="font-bold text-white mb-4">
              <T>{t('consumer.latestNotification')}</T>
            </h3>

            {notifLoading ? (
              <div className="flex items-center gap-2 text-gray-500 text-sm">
                <Loader2 size={14} className="animate-spin" />
                <span>Loading...</span>
              </div>
            ) : latestNotif ? (
              <div className="flex gap-3 text-sm">
                {/* Pulsing green = unread, gray = read */}
                <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${
                  latestNotif.is_read ? 'bg-gray-500' : 'bg-primary animate-pulse'
                }`} />
                <div className="flex-1 min-w-0">
                  <p className="text-gray-300 leading-snug break-words">{latestNotif.message}</p>
                  <p className="text-gray-600 text-xs mt-1">{timeAgo(latestNotif.created_at)}</p>
                </div>
              </div>
            ) : (
              <p className="text-gray-500 text-sm italic">No notifications yet.</p>
            )}

            <Link
              to="/notifications"
              className="text-primary text-xs font-bold mt-4 inline-block hover:underline"
            >
              <T>{t('consumer.viewAllNotifs')}</T>
            </Link>
          </div>
        </div>

        {/* ── Right column: Recommendations + AI CTA ─────────────────────────── */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Sparkles className="text-primary" /> <T>{t('consumer.recommended')}</T>
            </h2>
            <Link to="/marketplace" className="text-primary text-sm font-semibold hover:underline">
              <T>{t('common.viewAll')}</T>
            </Link>
          </div>

          {loading ? (
            <div className="py-12 flex justify-center"><Loader2 className="animate-spin text-primary" /></div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {displayRecs.map((p) => (
                <div key={p.id} className="card-dark flex gap-4 group hover:bg-white/[0.02] transition-all">
                  <div className="w-24 h-24 bg-dark-secondary rounded-xl flex items-center justify-center text-primary flex-shrink-0">
                    <Heart size={24} />
                  </div>
                  <div className="flex-grow flex flex-col justify-between">
                    <div>
                      <h4 className="font-bold text-white group-hover:text-primary transition-colors">
                        {p.displayName || p.name}
                      </h4>
                      <div className="flex items-center gap-1 text-amber-400 text-xs mt-1">
                        <Star size={12} fill="currentColor" /> <span>{p.rating}</span>
                      </div>
                    </div>
                    <div className="flex justify-between items-end">
                      <p className="text-lg font-bold text-white">
                        ₹{p.price} <span className="text-[10px] text-gray-500">/ {p.displayUnit || p.unit}</span>
                      </p>
                      <button className="p-2 bg-primary/10 text-primary rounded-lg hover:bg-primary hover:text-white transition-all">
                        <ShoppingBag size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* AI Advisor CTA */}
          <div className="card-dark bg-gradient-to-r from-dark-card to-primary/5 border-primary/20 p-8 flex flex-col md:flex-row items-center justify-between gap-6 mt-8">
            <div className="text-center md:text-left">
              <h3 className="text-xl font-bold text-white mb-1"><T>{t('consumer.aiHelpTitle')}</T></h3>
              <p className="text-gray-400 text-sm"><T>{t('consumer.aiHelpDesc')}</T></p>
            </div>
            <Link to="/ai-chat" className="btn-green whitespace-nowrap px-8">
              <T>{t('consumer.talkToAi')}</T>
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
};

export default ConsumerDashboard;