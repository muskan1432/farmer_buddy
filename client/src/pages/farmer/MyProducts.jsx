import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Edit, Trash2, Plus, Search, Filter, Loader2, Package, X, Save, ChevronDown, Star } from 'lucide-react';
import T from '../../components/T';
import { useTranslationContext } from '../../context/TranslationContext';
import API from '../../api';
import { getAcceptedRevenue, getDeliveredRevenue } from '../../utils/revenue';

// ── Inline Edit Modal ─────────────────────────────────────────────────────────
const EditModal = ({ product, onClose, onSaved }) => {
  const [form, setForm] = useState({
    name: product.name,
    price: product.price,
    quantity: product.quantity,
    unit: product.unit,
    category: product.category,
    season: product.season,
  });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  const handleSave = async () => {
    setSaving(true);
    setErr('');
    try {
      await API.put(`/products/${product.id}`, form);
      onSaved();
      onClose();
    } catch (e) {
      setErr(e.response?.data?.error || 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
      <div className="bg-[#1a1a2e] border border-white/10 rounded-2xl w-full max-w-md shadow-2xl p-8 space-y-5">
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-bold text-white">Edit Product</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
            <X size={22} />
          </button>
        </div>

        {err && <p className="text-red-400 text-sm bg-red-400/10 px-3 py-2 rounded-lg">{err}</p>}

        <div className="grid grid-cols-2 gap-4">
          {[
            { label: 'Name', key: 'name', type: 'text' },
            { label: 'Price (₹)', key: 'price', type: 'number' },
            { label: 'Stock', key: 'quantity', type: 'number' },
            { label: 'Unit', key: 'unit', type: 'text' },
            { label: 'Category', key: 'category', type: 'text' },
          ].map(f => (
            <div key={f.key} className={f.key === 'name' ? 'col-span-2' : ''}>
              <label className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-1 block">{f.label}</label>
              <input
                type={f.type}
                className="input-dark w-full"
                value={form[f.key]}
                onChange={e => setForm({ ...form, [f.key]: e.target.value })}
              />
            </div>
          ))}
          <div>
            <label className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-1 block">Season</label>
            <select
              className="input-dark w-full"
              value={form.season}
              onChange={e => setForm({ ...form, season: e.target.value })}
            >
              {['All', 'Kharif', 'Rabi', 'Summer', 'Winter'].map(s => (
                <option key={s} value={s.toLowerCase()}>{s}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex gap-3 pt-2">
          <button onClick={onClose} className="flex-1 py-2 border border-white/10 rounded-xl text-gray-400 hover:text-white transition-all">
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 btn-green py-2 flex items-center justify-center gap-2"
          >
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
};

// ── Filter Panel ──────────────────────────────────────────────────────────────
const CATEGORIES = ['All', 'vegetable', 'fruit', 'grain', 'spice', 'flower', 'dairy', 'other'];
const SEASONS = ['All', 'kharif', 'rabi', 'summer', 'winter'];

const FilterPanel = ({ filters, onChange, onClear, onClose }) => (
  <div className="bg-dark-card border border-white/10 rounded-2xl p-6 space-y-5 shadow-2xl">
    <div className="flex justify-between items-center">
      <h3 className="font-bold text-white">Filter Products</h3>
      <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors"><X size={18} /></button>
    </div>
    <div>
      <label className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-2 block">Category</label>
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map(c => (
          <button
            key={c}
            onClick={() => onChange('category', c === 'All' ? '' : c)}
            className={`px-3 py-1 rounded-full text-xs font-bold border transition-all
              ${(c === 'All' && !filters.category) || filters.category === c
                ? 'bg-primary text-white border-primary'
                : 'border-white/10 text-gray-400 hover:border-primary/50'}`}
          >
            {c}
          </button>
        ))}
      </div>
    </div>
    <div>
      <label className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-2 block">Season</label>
      <div className="flex flex-wrap gap-2">
        {SEASONS.map(s => (
          <button
            key={s}
            onClick={() => onChange('season', s === 'All' ? '' : s)}
            className={`px-3 py-1 rounded-full text-xs font-bold border transition-all
              ${(s === 'All' && !filters.season) || filters.season === s
                ? 'bg-primary text-white border-primary'
                : 'border-white/10 text-gray-400 hover:border-primary/50'}`}
          >
            {s}
          </button>
        ))}
      </div>
    </div>
    <div className="grid grid-cols-2 gap-3">
      <div>
        <label className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-1 block">Min Price (₹)</label>
        <input type="number" className="input-dark w-full py-1.5 text-sm" value={filters.minPrice}
          onChange={e => onChange('minPrice', e.target.value)} placeholder="0" />
      </div>
      <div>
        <label className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-1 block">Max Price (₹)</label>
        <input type="number" className="input-dark w-full py-1.5 text-sm" value={filters.maxPrice}
          onChange={e => onChange('maxPrice', e.target.value)} placeholder="∞" />
      </div>
    </div>
    <button onClick={onClear} className="text-xs text-gray-500 hover:text-primary transition-colors">
      Clear all filters
    </button>
  </div>
);

// ── Main Component ────────────────────────────────────────────────────────────
const MyProducts = () => {
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showFilter, setShowFilter] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [filters, setFilters] = useState({ category: '', season: '', minPrice: '', maxPrice: '' });
  const [revenue, setRevenue] = useState({ delivered: 0, accepted: 0 });

  const { translate, currentLanguage, languageVersion } = useTranslationContext();
  const [displayProducts, setDisplayProducts] = useState([]);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const [prodRes, ordersRes] = await Promise.all([
        API.get('/products/my-products'),
        API.get('/orders/farmer')
      ]);

      setProducts(prodRes.data);
      const orders = ordersRes.data || [];
      setRevenue({ 
        delivered: getDeliveredRevenue(orders), 
        accepted: getAcceptedRevenue(orders) 
      });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchProducts(); }, []);

  useEffect(() => {
    const translateProducts = async () => {
      if (currentLanguage === 'en') { setDisplayProducts(products); return; }
      const translated = await Promise.all(products.map(async (p) => ({
        ...p,
        displayName: await translate(p.name),
        displayCategory: await translate(p.category),
        displayUnit: await translate(p.unit)
      })));
      setDisplayProducts(translated);
    };
    translateProducts();
  }, [products, currentLanguage, languageVersion, translate]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this product?')) return;
    try {
      await API.delete(`/products/${id}`);
      setProducts(products.filter(p => p.id !== id));
    } catch (err) { console.error(err); }
  };

  const handleFilterChange = (key, value) => setFilters(f => ({ ...f, [key]: value }));
  const clearFilters = () => setFilters({ category: '', season: '', minPrice: '', maxPrice: '' });

  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  const filteredProducts = displayProducts.filter(p => {
    const name = (p.displayName || p.name).toLowerCase();
    if (search && !name.includes(search.toLowerCase())) return false;
    if (filters.category && p.category !== filters.category) return false;
    if (filters.season && p.season !== filters.season) return false;
    if (filters.minPrice && parseFloat(p.price) < parseFloat(filters.minPrice)) return false;
    if (filters.maxPrice && parseFloat(p.price) > parseFloat(filters.maxPrice)) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Edit Modal */}
      {editingProduct && (
        <EditModal
          product={editingProduct}
          onClose={() => setEditingProduct(null)}
          onSaved={fetchProducts}
        />
      )}

      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white"><T>My Products</T></h1>
          <p className="text-gray-400 mt-1"><T>Manage your inventory and listings.</T></p>
        </div>
        <Link to="/farmer/add-product" className="btn-green flex items-center gap-2">
          <Plus size={20} /> <T>Add New Product</T>
        </Link>
      </header>

      {/* Revenue Summary */}
      {!loading && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="card-dark border-l-4 border-primary flex items-center gap-4 py-4">
            <div className="p-3 rounded-xl bg-primary/10 text-primary text-lg font-bold">₹</div>
            <div>
              <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">Delivered Revenue</p>
              <p className="text-xl font-bold text-white">₹{revenue.delivered.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</p>
            </div>
          </div>
          <div className="card-dark border-l-4 border-blue-400 flex items-center gap-4 py-4">
            <div className="p-3 rounded-xl bg-blue-400/10 text-blue-400 text-lg font-bold">₹</div>
            <div>
              <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">Accepted Revenue</p>
              <p className="text-xl font-bold text-white">₹{revenue.accepted.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</p>
              <p className="text-[10px] text-gray-600">Confirmed + Dispatched + Delivered</p>
            </div>
          </div>
          <div className="card-dark border-l-4 border-amber-400 flex items-center gap-4 py-4">
            <div className="p-3 rounded-xl bg-amber-400/10 text-amber-400 text-lg font-bold">#</div>
            <div>
              <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">Total Listings</p>
              <p className="text-xl font-bold text-white">{products.length}</p>
            </div>
          </div>
        </div>
      )}

      {/* Search + Filter */}
      <div className="space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-grow">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={20} />
            <input
              type="text"
              className="input-dark w-full pl-12"
              placeholder="Search your products..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <button
            onClick={() => setShowFilter(v => !v)}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl border font-semibold text-sm transition-all
              ${showFilter || activeFilterCount > 0
                ? 'bg-primary/10 border-primary text-primary'
                : 'bg-dark-card border-white/10 text-gray-400 hover:text-white hover:border-white/30'}`}
          >
            <Filter size={18} />
            Filter
            {activeFilterCount > 0 && (
              <span className="ml-1 w-5 h-5 rounded-full bg-primary text-white text-[10px] flex items-center justify-center font-bold">
                {activeFilterCount}
              </span>
            )}
            <ChevronDown size={14} className={`transition-transform ${showFilter ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {showFilter && (
          <FilterPanel
            filters={filters}
            onChange={handleFilterChange}
            onClear={clearFilters}
            onClose={() => setShowFilter(false)}
          />
        )}
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <Loader2 className="animate-spin text-primary w-12 h-12 mb-4" />
          <p className="text-gray-500"><T>Loading your inventory...</T></p>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="card-dark border-dashed border-2 border-white/10 flex flex-col items-center justify-center py-20 text-center">
          <Package className="text-gray-600 w-16 h-16 mb-4" />
          <h3 className="text-xl font-bold text-white"><T>No products found</T></h3>
          <p className="text-gray-400 mt-2 max-w-xs mx-auto">
            {search || activeFilterCount > 0
              ? <T>No products match your search or filters.</T>
              : <T>You haven't added any products yet. Start by adding your first product!</T>}
          </p>
          {!search && activeFilterCount === 0 && (
            <Link to="/farmer/add-product" className="text-primary hover:underline mt-4 font-semibold">
              <T>Add your first product</T> &rarr;
            </Link>
          )}
          {activeFilterCount > 0 && (
            <button onClick={clearFilters} className="text-primary hover:underline mt-3 text-sm font-semibold">
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="card-dark overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-dark-secondary text-gray-400 text-xs uppercase tracking-wider">
                  <th className="px-6 py-4 font-bold"><T>Product</T></th>
                  <th className="px-6 py-4 font-bold"><T>Category</T></th>
                  <th className="px-6 py-4 font-bold"><T>Price</T></th>
                  <th className="px-6 py-4 font-bold"><T>Stock</T></th>
                  <th className="px-6 py-4 font-bold"><T>Season</T></th>
                  <th className="px-6 py-4 font-bold text-right"><T>Actions</T></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredProducts.map((product) => (
                  <tr key={product.id} className="hover:bg-white/[0.02] transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-dark-secondary flex items-center justify-center text-primary overflow-hidden flex-shrink-0">
                          {product.image_url
                            ? <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
                            : <Package size={20} />}
                        </div>
                        <div>
                          <p className="font-bold text-white">{product.displayName || product.name}</p>
                          <div className="flex items-center gap-1 text-amber-400 mt-0.5">
                            <Star size={10} fill="currentColor" />
                            <span className="text-[10px] font-bold">{parseFloat(product.avg_rating || 4.5).toFixed(1)}</span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-gray-400 capitalize">{product.displayCategory || product.category}</td>
                    <td className="px-6 py-4 text-white font-semibold">
                      ₹{product.price} <span className="text-[10px] text-gray-500">/{product.displayUnit || product.unit}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded-md text-xs font-bold ${product.quantity < 10 ? 'bg-red-400/10 text-red-400' : 'bg-primary/10 text-primary'}`}>
                        {product.quantity} {product.displayUnit || product.unit}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="bg-white/5 px-2 py-1 rounded text-xs capitalize"><T>{product.season}</T></span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => setEditingProduct(product)}
                          title="Edit"
                          className="p-2 text-gray-400 hover:text-primary hover:bg-primary/10 rounded-lg transition-all"
                        >
                          <Edit size={18} />
                        </button>
                        <button
                          onClick={() => handleDelete(product.id)}
                          title="Delete"
                          className="p-2 text-gray-400 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-all"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyProducts;
