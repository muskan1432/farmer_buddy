import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Warehouse, MapPin, Phone, User, Box, ArrowRight, Loader2, Info, CheckCircle, XCircle } from 'lucide-react';
import T from '../../components/T';
import { useTranslationContext } from '../../context/TranslationContext';
import API from '../../api';

// ── Simple toast ──────────────────────────────────────────────────────────────
const Toast = ({ msg, type, onClose }) => {
  useEffect(() => { const t = setTimeout(onClose, 3500); return () => clearTimeout(t); }, [onClose]);
  return (
    <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3 rounded-xl shadow-2xl text-white text-sm font-medium transition-all
      ${type === 'success' ? 'bg-green-600' : 'bg-red-600'}`}>
      {type === 'success' ? <CheckCircle size={18} /> : <XCircle size={18} />}
      {msg}
    </div>
  );
};

const GodownManagement = () => {
  const { user } = useAuth();
  const { translate, currentLanguage, languageVersion } = useTranslationContext();

  const [godowns, setGodowns]               = useState([]);
  const [areaMatch, setAreaMatch]           = useState(null); // null=loading, true=matched, false=fallback
  const [assignments, setAssignments]       = useState([]);
  const [products, setProducts]             = useState([]);
  const [loading, setLoading]               = useState(true);
  const [assigning, setAssigning]           = useState(false);
  const [selectedGodown, setSelectedGodown] = useState('');
  const [selectedProduct, setSelectedProduct] = useState('');
  const [assignQty, setAssignQty]           = useState('');

  const [displayGodowns, setDisplayGodowns]         = useState([]);
  const [displayAssignments, setDisplayAssignments] = useState([]);
  const [displayProducts, setDisplayProducts]       = useState([]);

  const [toast, setToast] = useState(null);
  const showToast = (msg, type = 'success') => setToast({ msg, type });

  // ── Fetch all data ──────────────────────────────────────────────────────────
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      const [gRes, aRes, pRes] = await Promise.all([
        fetch(`http://localhost:5000/api/godowns?area=${encodeURIComponent(user.area || '')}`, { headers }),
        fetch(`http://localhost:5000/api/godowns/farmer/${user.id}`, { headers }),
        fetch('http://localhost:5000/api/products/my-products', { headers })
          .then(r => r.ok ? r.json() : fetch('http://localhost:5000/api/products?farmer=true', { headers }).then(r2 => r2.json()))
      ]);

      const gData = await gRes.json();
      const aData = await aRes.json();

      // gData shape: { godowns: [], areaMatch: bool }
      const godownList = Array.isArray(gData) ? gData : (gData.godowns || []);
      const matched    = gData.areaMatch !== undefined ? gData.areaMatch : !gData.fallback;

      setGodowns(godownList);
      setAreaMatch(matched);
      setAssignments(Array.isArray(aData) ? aData : []);

      // Filter only this farmer's products
      const pList = Array.isArray(pRes) ? pRes : (pRes.products || []);
      setProducts(pList.filter(p => !p.farmer_id || p.farmer_id === user.id));

      // Check occupancy alerts and create notifications
      const nearlyFull = (Array.isArray(aData) ? aData : []).filter(a => a.occupancy_percentage > 85);
      for (const a of nearlyFull) {
        try {
          await fetch('http://localhost:5000/api/notifications', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({
              user_id: user.id,
              message: `Warning: Godown ${a.godown_name} is over 85% full. Please arrange to move your produce.`
            })
          });
        } catch (_) { /* non-critical */ }
      }
    } catch (err) {
      console.error('GodownManagement fetchData error:', err);
    } finally {
      setLoading(false);
    }
  }, [user?.id, user?.area]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // ── Translation ─────────────────────────────────────────────────────────────
  useEffect(() => {
    const translateAll = async () => {
      if (currentLanguage === 'en') {
        setDisplayGodowns(godowns);
        setDisplayAssignments(assignments);
        setDisplayProducts(products);
        return;
      }
      const [tG, tA, tP] = await Promise.all([
        Promise.all(godowns.map(async g => ({ ...g, displayName: await translate(g.name), displayArea: await translate(g.area) }))),
        Promise.all(assignments.map(async a => ({ ...a, displayProductName: await translate(a.product_name), displayGodownName: await translate(a.godown_name) }))),
        Promise.all(products.map(async p => ({ ...p, displayName: await translate(p.name) })))
      ]);
      setDisplayGodowns(tG);
      setDisplayAssignments(tA);
      setDisplayProducts(tP);
    };
    translateAll();
  }, [godowns, assignments, products, currentLanguage, languageVersion, translate]);

  // ── Populate qty from selected product ─────────────────────────────────────
  useEffect(() => {
    if (selectedProduct) {
      const prod = products.find(p => String(p.id) === String(selectedProduct));
      if (prod) setAssignQty(String(prod.quantity || ''));
    } else {
      setAssignQty('');
    }
  }, [selectedProduct, products]);

  // ── Assign ─────────────────────────────────────────────────────────────────
  const handleAssign = async (godownId) => {
    const gId = godownId || selectedGodown;
    if (!selectedProduct) return showToast('Please select a product first', 'error');
    if (!gId)             return showToast('Please select a godown', 'error');
    if (!assignQty || Number(assignQty) <= 0) return showToast('Enter a valid quantity', 'error');

    setAssigning(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:5000/api/godowns/assign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ godown_id: gId, product_id: selectedProduct, quantity: Number(assignQty) })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Assignment failed');
      showToast('Godown space assigned successfully!', 'success');
      setSelectedProduct('');
      setSelectedGodown('');
      setAssignQty('');
      fetchData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setAssigning(false);
    }
  };

  // ── Release ─────────────────────────────────────────────────────────────────
  const handleRelease = async (assignmentId) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`http://localhost:5000/api/godowns/release/${assignmentId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) { showToast('Assignment released', 'success'); fetchData(); }
      else { const d = await res.json(); showToast(d.error || 'Release failed', 'error'); }
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const selectedProductObj = products.find(p => String(p.id) === String(selectedProduct));

  return (
    <div className="space-y-8">
      {toast && <Toast msg={toast.msg} type={toast.type} onClose={() => setToast(null)} />}

      <header>
        <h1 className="text-3xl font-bold text-white"><T>Godown Management</T></h1>
        <p className="text-gray-400 mt-1"><T>Manage warehouse storage for your bulk produce.</T></p>
      </header>

      {/* Assign form — product + qty selectors at top */}
      <div className="card-dark flex flex-wrap gap-4 items-end">
        <div className="flex flex-col gap-1 flex-1 min-w-[160px]">
          <label className="text-xs text-gray-500 font-medium"><T>Select Product</T></label>
          <select
            className="input-dark py-2 text-sm"
            value={selectedProduct}
            onChange={e => setSelectedProduct(e.target.value)}
          >
            <option value=""><T>Choose your product</T></option>
            {displayProducts.map(p => (
              <option key={p.id} value={p.id}>{p.displayName || p.name}</option>
            ))}
          </select>
        </div>

        {selectedProduct && (
          <div className="flex flex-col gap-1 w-40">
            <label className="text-xs text-gray-500 font-medium"><T>Quantity (kg)</T></label>
            <input
              type="number"
              min="1"
              max={selectedProductObj?.quantity || undefined}
              value={assignQty}
              onChange={e => setAssignQty(e.target.value)}
              className="input-dark py-2 text-sm"
              placeholder="e.g. 500"
            />
            {selectedProductObj && (
              <span className="text-[10px] text-gray-500">Available: {selectedProductObj.quantity} kg</span>
            )}
          </div>
        )}

        <p className="text-xs text-gray-500 self-center">
          <T>Click "Assign Space" on any godown below to store your produce there.</T>
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Available Godowns */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Warehouse className="text-primary" />
              <T>Available Godowns</T>
              {!loading && <span className="text-gray-400 text-base font-normal">— {user?.area}</span>}
            </h2>
          </div>

          {/* Area match banner */}
          {areaMatch === true && (
            <div className="p-3 bg-green-500/10 border border-green-500/20 rounded-xl text-xs text-green-400 flex items-center gap-2">
              <span className="font-bold">✓</span> Showing godowns available in <span className="font-bold">{user?.area}</span>
            </div>
          )}
          {areaMatch === false && (
            <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-xs text-amber-400">
              ⚠ No godowns found in <span className="font-bold">{user?.area}</span> — showing all available godowns
            </div>
          )}

          {loading ? (
            <div className="py-20 flex justify-center"><Loader2 className="animate-spin text-primary" /></div>
          ) : godowns.length === 0 ? (
            <div className="card-dark text-center py-12 text-gray-500"><T>No godowns available.</T></div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {displayGodowns.map(g => {
                const occ = g.occupancy_percentage || 0;
                const nearlyFull = occ > 85;
                return (
                  <div key={g.id} className={`card-dark border-l-4 transition-all ${nearlyFull ? 'border-red-500' : 'border-primary/40 hover:border-primary'}`}>
                    <div className="flex justify-between items-start mb-3">
                      <h3 className="font-bold text-white">{g.displayName || g.name}</h3>
                      <div className="flex flex-col items-end gap-1">
                        <span className="text-xs text-gray-500 flex items-center gap-1"><MapPin size={12} />{g.displayArea || g.area}</span>
                        {nearlyFull && <span className="text-[10px] bg-red-500/20 text-red-400 px-2 py-0.5 rounded font-bold">Nearly Full</span>}
                      </div>
                    </div>

                    <div className="space-y-1 mb-4">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500"><T>Occupancy</T></span>
                        <span className={`font-bold ${nearlyFull ? 'text-red-400' : 'text-primary'}`}>{Math.round(occ)}%</span>
                      </div>
                      <div className="h-2 bg-dark rounded-full overflow-hidden">
                        <div className={`h-full transition-all duration-700 ${nearlyFull ? 'bg-red-400' : 'bg-primary'}`} style={{ width: `${occ}%` }} />
                      </div>
                      <p className="text-xs text-gray-500"><T>Capacity</T>: {g.total_capacity} kg</p>
                    </div>

                    <div className="pt-3 border-t border-white/5 flex flex-col gap-2">
                      <div className="flex items-center gap-2 text-xs text-gray-400"><User size={14} /><span><T>Contact</T>: {g.contact_person}</span></div>
                      <div className="flex items-center gap-2 text-xs text-gray-400 mb-3"><Phone size={14} /><span>{g.contact_phone}</span></div>
                      <button
                        onClick={() => handleAssign(g.id)}
                        disabled={assigning || !selectedProduct}
                        className="btn-green w-full py-2 text-sm flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        {assigning ? <Loader2 size={16} className="animate-spin" /> : <ArrowRight size={16} />}
                        <T>Assign Space</T>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* My Assignments */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Box className="text-secondary" /> <T>My Assignments</T>
          </h2>

          <div className="space-y-4">
            {assignments.length === 0 ? (
              <div className="card-dark bg-white/5 border-dashed text-center py-12 text-gray-500 text-sm italic">
                <T>No active godown assignments.</T>
              </div>
            ) : (
              displayAssignments.map(a => {
                const occ = a.occupancy_percentage || 0;
                const nearlyFull = occ > 85;
                return (
                  <div key={a.id} className={`card-dark border-l-4 ${nearlyFull ? 'border-red-500' : 'border-secondary'}`}>
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-bold text-white">{a.displayProductName || a.product_name}</h4>
                      <div className="flex flex-col items-end gap-1">
                        <span className="text-[10px] bg-secondary/10 text-secondary px-2 py-0.5 rounded uppercase font-bold">Active</span>
                        {nearlyFull && <span className="text-[10px] bg-red-500/20 text-red-400 px-2 py-0.5 rounded font-bold">Nearly Full</span>}
                      </div>
                    </div>

                    <div className="space-y-1 text-sm mb-3">
                      <p className="text-gray-400 flex justify-between"><span><T>Godown</T>:</span><span className="text-white">{a.displayGodownName || a.godown_name}</span></p>
                      <p className="text-gray-400 flex justify-between"><span><T>Stored</T>:</span><span className="text-white">{a.quantity_stored} kg</span></p>
                      <p className="text-gray-400 flex justify-between"><span><T>Since</T>:</span><span className="text-white">{new Date(a.assigned_date).toLocaleDateString()}</span></p>
                      <p className="text-gray-400 flex justify-between"><span><T>Days</T>:</span><span className="text-white">{a.days_since_assigned ?? '—'} days</span></p>
                    </div>

                    {/* Occupancy bar */}
                    <div className="mb-3">
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-gray-500">Godown occupancy</span>
                        <span className={nearlyFull ? 'text-red-400 font-bold' : 'text-gray-400'}>{Math.round(occ)}%</span>
                      </div>
                      <div className="h-1.5 bg-dark rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${nearlyFull ? 'bg-red-400' : 'bg-secondary'}`} style={{ width: `${occ}%` }} />
                      </div>
                    </div>

                    <button
                      onClick={() => handleRelease(a.id)}
                      className="w-full py-2 border border-red-500/20 text-red-500 hover:bg-red-500 hover:text-white rounded-lg text-xs font-bold transition-all"
                    >
                      <T>Release Assignment</T>
                    </button>
                  </div>
                );
              })
            )}

            <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-xl flex gap-3">
              <Info className="text-blue-400 flex-shrink-0" size={20} />
              <p className="text-xs text-gray-400 leading-relaxed">
                <span className="text-blue-400 font-bold"><T>Note</T>:</span>{' '}
                <T>Godown assignments are valid for 30 days. Please release or renew your assignment before expiry to avoid penalties.</T>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GodownManagement;
