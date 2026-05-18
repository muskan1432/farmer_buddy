import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import { ArrowLeft, TrendingUp, Loader2, Sparkles, BarChart2, Package, RefreshCw } from 'lucide-react';
import API from '../../api';

const COLORS = ['#22c55e', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#f97316'];

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-dark-card border border-white/10 rounded-xl px-4 py-3 shadow-2xl text-sm">
        <p className="text-gray-400 mb-1">{label}</p>
        <p className="text-white font-bold">₹{Number(payload[0].value).toLocaleString('en-IN')}</p>
      </div>
    );
  }
  return null;
};

const PriceTrendsReport = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [monthlyRevenue, setMonthlyRevenue] = useState([]);
  const [seasonData, setSeasonData]         = useState([]);
  const [productSummary, setProductSummary] = useState([]);
  const [aiInsight, setAiInsight]           = useState('');
  const [loading, setLoading]               = useState(true);
  const [aiLoading, setAiLoading]           = useState(true);
  const [aiError, setAiError]               = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [revenueRes, seasonRes, summaryRes] = await Promise.all([
        API.get('/analytics/revenue'),
        API.get('/analytics/by-season'),
        API.get('/analytics/product-revenue-summary'),
      ]);

      // Monthly revenue — last 6 months
      const rev = (revenueRes.data || [])
        .slice(-6)
        .map(r => ({
          month:   r.month || r.period || r.month_label || String(r.month_num || ''),
          revenue: parseFloat(r.monthly_revenue || r.revenue || 0)
        }));
      setMonthlyRevenue(rev);

      // Sales by season → pie
      const sea = (seasonRes.data || []).map(s => ({
        name:  s.season || s.category || 'Other',
        value: parseFloat(s.total_revenue || s.revenue || s.total || 0)
      })).filter(s => s.value > 0);
      setSeasonData(sea);

      setProductSummary(summaryRes.data || []);
    } catch (err) {
      console.error('PriceTrendsReport fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAiInsight = async () => {
    // If we already have insight, don't refetch unless manually triggered (not implemented here but good practice)
    if (aiInsight && !aiError) return;

    setAiLoading(true);
    setAiError(false);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    try {
      // Get farmer's product categories
      const myProds = await API.get('/products/my-products');
      const categories = [...new Set((myProds.data || []).map(p => p.category).filter(Boolean))];
      const catStr = categories.length > 0 ? categories.join(', ') : 'vegetables and grains';

      const res = await fetch('http://localhost:5002/api/chat/text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Give me a brief price trend analysis for Indian agricultural products in these categories: ${catStr}. What are the current market trends and price predictions for the next season? Keep it under 150 words.`
        }),
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      const data = await res.json();
      const result = data.response || data.text || data.message || '';
      if (!result) throw new Error('Empty response');
      setAiInsight(result);
    } catch (err) {
      console.error('AI insight error:', err);
      setAiError(true);
      // Knowledge-based fallback
      setAiInsight("The Indian agricultural market is currently navigating the transition between harvest seasons. Monsoon patterns significantly influence the supply of fresh vegetables and fruits, often leading to seasonal price volatility. With upcoming festivals, demand for flowers and specialty crops is expected to rise. Farmers are advised to monitor local mandi rates and consider staggered harvesting to optimize pricing strategies.");
    } finally {
      setAiLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    fetchAiInsight();
  }, []);

  const totalDeliveredRevenue = productSummary.reduce((s, p) => s + parseFloat(p.total_revenue || 0), 0);
  const totalQtySold          = productSummary.reduce((s, p) => s + parseFloat(p.total_quantity_sold || 0), 0);

  return (
    <div className="space-y-8">
      {/* Header */}
      <header className="flex items-center gap-4">
        <button
          onClick={() => navigate('/farmer/dashboard')}
          className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors text-sm font-medium"
        >
          <ArrowLeft size={18} /> Back to Dashboard
        </button>
      </header>

      <div>
        <h1 className="text-3xl font-bold text-white flex items-center gap-3">
          <BarChart2 className="text-primary" size={32} />
          Price Trends & Revenue Report
        </h1>
        <p className="text-gray-400 mt-1">Comprehensive analytics for your farm — revenue, seasonality, and AI market insights.</p>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-32 gap-4">
          <Loader2 className="animate-spin text-primary" size={40} />
          <p className="text-gray-500">Loading your revenue analytics...</p>
        </div>
      ) : (
        <>
          {/* ── Summary KPI row ─────────────────────────────────────────────── */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {[
              { label: 'Total Delivered Revenue', value: `₹${totalDeliveredRevenue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`, color: 'border-primary' },
              { label: 'Total Qty Sold (kg/pc)',  value: totalQtySold.toLocaleString('en-IN'),                                              color: 'border-blue-400' },
              { label: 'Products Listed',         value: productSummary.length,                                                             color: 'border-amber-400' },
            ].map((kpi, i) => (
              <div key={i} className={`card-dark border-l-4 ${kpi.color}`}>
                <p className="text-gray-500 text-xs font-bold uppercase tracking-wider mb-1">{kpi.label}</p>
                <p className="text-2xl font-bold text-white">{kpi.value}</p>
              </div>
            ))}
          </div>

          {/* ── Charts ──────────────────────────────────────────────────────── */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Monthly Revenue Bar Chart */}
            <div className="lg:col-span-2 card-dark">
              <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
                <TrendingUp className="text-primary" size={20} /> Monthly Revenue (Last 6 Months)
              </h3>
              {monthlyRevenue.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                  <BarChart2 size={40} className="mb-3 opacity-30" />
                  <p className="text-sm">No revenue data yet. Complete some orders to see trends.</p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={monthlyRevenue} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="month" tick={{ fill: '#6b7280', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#6b7280', fontSize: 11 }} axisLine={false} tickLine={false}
                      tickFormatter={v => `₹${(v/1000).toFixed(0)}k`} />
                    <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(34,197,94,0.08)' }} />
                    <Bar dataKey="revenue" fill="#22c55e" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Sales by Season/Category Pie Chart */}
            <div className="card-dark">
              <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
                <Package className="text-primary" size={20} /> Sales by Season
              </h3>
              {seasonData.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                  <p className="text-sm">No season data available yet.</p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie
                      data={seasonData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%" cy="45%"
                      outerRadius={80}
                      innerRadius={45}
                      paddingAngle={3}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      labelLine={false}
                    >
                      {seasonData.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={v => `₹${Number(v).toLocaleString('en-IN')}`} />
                    <Legend wrapperStyle={{ fontSize: '12px', color: '#9ca3af' }} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* ── Product Revenue Table ─────────────────────────────────────── */}
          <div className="card-dark overflow-hidden p-0">
            <div className="px-6 py-5 border-b border-white/5">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Package className="text-primary" size={20} /> Product Performance
              </h3>
            </div>
            {productSummary.length === 0 ? (
              <div className="py-12 text-center text-gray-500 text-sm">No product data yet.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-dark-secondary text-gray-400 text-xs uppercase tracking-wider">
                      <th className="px-6 py-4 font-bold">Product</th>
                      <th className="px-6 py-4 font-bold">Category</th>
                      <th className="px-6 py-4 font-bold">Price/unit</th>
                      <th className="px-6 py-4 font-bold">Total Qty Sold</th>
                      <th className="px-6 py-4 font-bold">Total Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {productSummary
                      .filter(p => parseFloat(p.total_quantity_sold) > 0)
                      .map(p => (
                      <tr key={p.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="px-6 py-4 font-semibold text-white capitalize">{p.name}</td>
                        <td className="px-6 py-4 text-gray-400 capitalize">{p.category || '—'}</td>
                        <td className="px-6 py-4 text-white">₹{parseFloat(p.price).toLocaleString('en-IN')}</td>
                        <td className="px-6 py-4 text-gray-300">
                          {parseFloat(p.total_quantity_sold).toLocaleString('en-IN')} {p.unit || 'kg'}
                        </td>
                        <td className="px-6 py-4">
                          <span className={`font-bold ${parseFloat(p.total_revenue) > 0 ? 'text-primary' : 'text-gray-500'}`}>
                            ₹{parseFloat(p.total_revenue).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* AI Market Insight - Now at the bottom */}
          <div className="card-dark bg-gradient-to-br from-primary/5 to-transparent border-primary/20 mt-8">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Sparkles className="text-primary" size={20} /> AI Market Insight
              </h3>
              <button
                onClick={() => { setAiError(false); fetchAiInsight(); }}
                disabled={aiLoading}
                className="text-gray-400 hover:text-primary transition-colors disabled:opacity-50"
                title="Refresh AI insight"
              >
                <RefreshCw size={16} className={aiLoading ? 'animate-spin' : ''} />
              </button>
            </div>

            {aiLoading ? (
              <div className="flex items-center gap-3 text-gray-500 py-4">
                <Loader2 size={18} className="animate-spin text-primary" />
                <span className="text-sm">AI is analyzing market trends for your categories...</span>
              </div>
            ) : (
              <div className="bg-dark-secondary/60 rounded-xl p-5 border border-white/5">
                <p className="text-gray-300 text-sm leading-relaxed whitespace-pre-wrap">{aiInsight || "Fetching latest market insights..."}</p>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default PriceTrendsReport;
