import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { 
  User, Mail, MapPin, Phone, CreditCard, Bell, Shield, Edit2, 
  Save, X, Camera, Plus, Trash2, CheckCircle, Loader2, Key, Activity, Trash, Eye
} from 'lucide-react';
import T from '../../components/T';
import { useTranslationContext } from '../../context/TranslationContext';
import API from '../../api';

const ConsumerProfile = () => {
  const { user, token, login, logout, updateUser } = useAuth();
  const { translate, currentLanguage, languageVersion } = useTranslationContext();
  
  const [activeTab, setActiveTab] = useState('info'); 
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    area: user?.area || '',
    language_pref: user?.language_pref || 'english'
  });
  
  const [showPhotoMenu, setShowPhotoMenu] = useState(false);
  const menuRef = useRef(null);
  const fileInputRef = useRef(null);

  const [payments, setPayments] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [notifications, setNotifications] = useState({
    order_updates: true,
    promotions: true,
    price_alerts: true,
    new_products: true,
    ai_tips: true
  });

  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentType, setPaymentType] = useState('upi'); 
  const [newPayment, setNewPayment] = useState({ upi: '', bank_name: '', acc_number: '', ifsc: '', holder: '' });
  
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [newAddress, setNewAddress] = useState({
    full_name: '', phone: '', address_line1: '', address_line2: '', city: '', state: '', pincode: '', landmark: ''
  });

  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });

  useEffect(() => {
    if (activeTab === 'payment') fetchPayments();
    if (activeTab === 'address') fetchAddresses();
    if (activeTab === 'notifications') fetchNotifications();
  }, [activeTab]);

  // Close photo menu on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setShowPhotoMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchPayments = async () => {
    try {
      const { data } = await API.get('/auth/payments');
      setPayments(data);
    } catch (err) { console.error(err); }
  };

  const fetchAddresses = async () => {
    try {
      const { data } = await API.get('/auth/addresses');
      setAddresses(data);
    } catch (err) { console.error(err); }
  };

  const fetchNotifications = async () => {
    try {
      const { data } = await API.get('/auth/notifications');
      setNotifications(data);
    } catch (err) { console.error(err); }
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData();
    Object.keys(profileForm).forEach(key => formData.append(key, profileForm[key]));

    try {
      const { data } = await API.put('/auth/profile', formData);
      updateUser(data.user);
      setIsEditing(false);
      setMessage({ type: 'success', text: 'Profile updated successfully!' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Update failed' });
    } finally {
      setLoading(false);
    }
  };

  const handlePicChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    setLoading(true);
    setShowPhotoMenu(false);
    const formData = new FormData();
    formData.append('image', file);
    // Append other fields too because backend expects them
    formData.append('name', profileForm.name);
    formData.append('phone', profileForm.phone);
    formData.append('area', profileForm.area);
    formData.append('language_pref', profileForm.language_pref);

    try {
      const { data } = await API.put('/auth/profile', formData);
      login(token, data.user); // Using login to refresh token and user in storage
      setMessage({ type: 'success', text: 'Photo updated successfully!' });
    } catch (err) {
      setMessage({ type: 'error', text: 'Photo upload failed' });
    } finally {
      setLoading(false);
    }
  };

  const deletePhoto = async () => {
    if (!window.confirm('Delete profile photo?')) return;
    
    setLoading(true);
    setShowPhotoMenu(false);
    try {
      const { data } = await API.put('/auth/profile', { 
        deleteProfilePicture: true,
        name: profileForm.name,
        phone: profileForm.phone,
        area: profileForm.area,
        language_pref: profileForm.language_pref
      });
      login(token, data.user);
      setMessage({ type: 'success', text: 'Photo deleted' });
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to delete photo' });
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentAdd = async (e) => {
    e.preventDefault();
    try {
      const details = paymentType === 'upi' ? { upi: newPayment.upi } : { 
        bank_name: newPayment.bank_name, 
        acc_number: newPayment.acc_number, 
        ifsc: newPayment.ifsc, 
        holder: newPayment.holder 
      };
      await API.post('/auth/payments', { type: paymentType, details });
      setShowPaymentModal(false);
      fetchPayments();
    } catch (err) { console.error(err); }
  };

  const handleAddressSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingAddressId) {
        await API.put(`/auth/addresses/${editingAddressId}`, newAddress);
      } else {
        await API.post('/auth/addresses', newAddress);
      }
      setShowAddressModal(false);
      setEditingAddressId(null);
      setNewAddress({ full_name: '', phone: '', address_line1: '', address_line2: '', city: '', state: '', pincode: '', landmark: '' });
      fetchAddresses();
    } catch (err) { console.error(err); }
  };

  const toggleNotification = async (key) => {
    const updated = { ...notifications, [key]: !notifications[key] };
    setNotifications(updated);
    try {
      await API.put('/auth/notifications', updated);
    } catch (err) { console.error(err); }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      return alert('Passwords do not match');
    }
    try {
      await API.put('/auth/password', { 
        currentPassword: passwordForm.currentPassword, 
        newPassword: passwordForm.newPassword 
      });
      setMessage({ type: 'success', text: 'Password changed successfully!' });
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) { alert(err.response?.data?.message || 'Password change failed'); }
  };

  const handleDeleteAccount = async () => {
    if (window.confirm('Are you absolutely sure? This cannot be undone.')) {
      try {
        await API.delete('/auth/account');
        logout();
      } catch (err) { console.error(err); }
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 flex flex-col md:flex-row gap-8">
      {/* Sidebar */}
      <div className="w-full md:w-72 flex-shrink-0 space-y-4">
        <div className="card-dark flex flex-col items-center py-10 text-center relative overflow-hidden group">
          <div 
            className="w-24 h-24 rounded-full bg-dark-secondary border-2 border-primary/20 flex items-center justify-center text-primary text-4xl font-bold mb-4 relative cursor-pointer overflow-hidden"
            onClick={() => setShowPhotoMenu(!showPhotoMenu)}
          >
            {user?.profile_picture ? (
              <img src={user.profile_picture} className="w-full h-full rounded-full object-cover" alt="Profile" />
            ) : (
              user?.name?.charAt(0).toUpperCase()
            )}
            <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <Camera className="text-white" size={24} />
            </div>
          </div>

          {/* Photo Options Menu */}
          {showPhotoMenu && (
            <div 
              ref={menuRef}
              className="absolute top-32 left-1/2 -translate-x-1/2 w-48 bg-dark-card border border-white/10 rounded-xl shadow-2xl z-50 overflow-hidden"
            >
              <button 
                onClick={() => { window.open(user.profile_picture); setShowPhotoMenu(false); }}
                disabled={!user.profile_picture}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm text-gray-300 hover:bg-primary/10 hover:text-primary transition-all disabled:opacity-50 disabled:hover:bg-transparent disabled:hover:text-gray-300"
              >
                <Eye size={16} /> <T>View Photo</T>
              </button>
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm text-gray-300 hover:bg-primary/10 hover:text-primary transition-all"
              >
                <Camera size={16} /> <T>Change Photo</T>
              </button>
              <button 
                onClick={deletePhoto}
                disabled={!user.profile_picture}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm text-red-500 hover:bg-red-500/10 transition-all disabled:opacity-50 disabled:hover:bg-transparent"
              >
                <Trash2 size={16} /> <T>Delete Photo</T>
              </button>
            </div>
          )}

          <input 
            type="file" 
            ref={fileInputRef} 
            className="hidden" 
            accept=".jpg,.jpeg" 
            onChange={handlePicChange} 
          />

          <h2 className="text-xl font-bold text-white">{user?.name}</h2>
          <p className="text-gray-500 text-sm">{user?.email}</p>
        </div>

        <nav className="card-dark p-2 space-y-1">
          {[
            { id: 'info', name: <T>Personal Info</T>, icon: <User size={18} /> },
            { id: 'payment', name: <T>Payment Methods</T>, icon: <CreditCard size={18} /> },
            { id: 'address', name: <T>Delivery Addresses</T>, icon: <MapPin size={18} /> },
            { id: 'notifications', name: <T>Notification Settings</T>, icon: <Bell size={18} /> },
            { id: 'security', name: <T>Privacy & Security</T>, icon: <Shield size={18} /> },
          ].map((item) => (
            <button 
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === item.id ? 'bg-primary/10 text-primary' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
            >
              {item.icon}
              <span className="font-medium text-sm">{item.name}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Main Panel */}
      <div className="flex-grow space-y-6">
        {loading && (
          <div className="flex justify-center">
            <Loader2 className="animate-spin text-primary" size={24} />
          </div>
        )}
        
        {message.text && (
          <div className={`p-4 rounded-xl flex items-center gap-3 font-bold ${message.type === 'success' ? 'bg-green-500/10 text-green-500 border border-green-500/20' : 'bg-red-500/10 text-red-500 border border-red-500/20'}`}>
            <CheckCircle size={20} />
            {message.text}
          </div>
        )}

        {/* Tab Content: Personal Info */}
        {activeTab === 'info' && (
          <div className="card-dark p-8">
            <div className="flex justify-between items-center mb-8">
              <h3 className="text-xl font-bold text-white flex items-center gap-2">
                <User className="text-primary" /> <T>Personal Information</T>
              </h3>
              {!isEditing ? (
                <button onClick={() => setIsEditing(true)} className="btn-green flex items-center gap-2 py-2 px-4">
                  <Edit2 size={16} /> <T>Edit Profile</T>
                </button>
              ) : (
                <div className="flex gap-2">
                   <button onClick={() => setIsEditing(false)} className="bg-dark px-4 py-2 rounded-lg text-gray-400 hover:text-white font-bold transition-all">
                    <T>Cancel</T>
                  </button>
                  <button onClick={handleProfileSubmit} disabled={loading} className="btn-green flex items-center gap-2 py-2 px-4 shadow-lg shadow-primary/20">
                    {loading ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
                    <T>Save Changes</T>
                  </button>
                </div>
              )}
            </div>

            <form className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-1">
                <label className="text-gray-500 text-xs font-bold uppercase tracking-widest"><T>Full Name</T></label>
                {isEditing ? (
                  <input className="input-dark w-full mt-1" value={profileForm.name} onChange={(e) => setProfileForm({...profileForm, name: e.target.value})} />
                ) : (
                  <p className="text-white text-lg font-medium py-2">{user?.name}</p>
                )}
              </div>
              <div className="space-y-1 opacity-60">
                <label className="text-gray-500 text-xs font-bold uppercase tracking-widest"><T>Email Address</T></label>
                <p className="text-white text-lg font-medium py-2">{user?.email}</p>
              </div>
              <div className="space-y-1">
                <label className="text-gray-500 text-xs font-bold uppercase tracking-widest"><T>Phone Number</T></label>
                {isEditing ? (
                  <input className="input-dark w-full mt-1" value={profileForm.phone} onChange={(e) => setProfileForm({...profileForm, phone: e.target.value})} />
                ) : (
                  <p className="text-white text-lg font-medium py-2">{user?.phone || 'Not provided'}</p>
                )}
              </div>
              <div className="space-y-1">
                <label className="text-gray-500 text-xs font-bold uppercase tracking-widest"><T>Area / Location</T></label>
                {isEditing ? (
                  <input className="input-dark w-full mt-1" value={profileForm.area} onChange={(e) => setProfileForm({...profileForm, area: e.target.value})} />
                ) : (
                  <p className="text-white text-lg font-medium py-2">{user?.area}</p>
                )}
              </div>
              <div className="space-y-1">
                <label className="text-gray-500 text-xs font-bold uppercase tracking-widest"><T>Language Preference</T></label>
                {isEditing ? (
                  <select 
                    className="input-dark w-full mt-1" 
                    value={profileForm.language_pref} 
                    onChange={(e) => setProfileForm({...profileForm, language_pref: e.target.value})}
                  >
                    <option value="english">English</option>
                    <option value="hindi">Hindi</option>
                    <option value="kannada">Kannada</option>
                  </select>
                ) : (
                  <p className="text-white text-lg font-medium py-2 capitalize">{user?.language_pref}</p>
                )}
              </div>
            </form>
          </div>
        )}

        {/* Tab Content: Payment Methods */}
        {activeTab === 'payment' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold text-white flex items-center gap-2">
                <CreditCard className="text-primary" /> <T>Payment Methods</T>
              </h3>
              <button onClick={() => setShowPaymentModal(true)} className="btn-green flex items-center gap-2 py-2 px-4">
                <Plus size={16} /> <T>Add New</T>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {payments.map((method) => {
                const details = typeof method.details === 'string' ? JSON.parse(method.details) : method.details;
                return (
                  <div key={method.id} className="card-dark border-white/5 hover:border-primary/30 transition-all flex flex-col justify-between p-6">
                    <div>
                      <div className="flex justify-between items-start mb-4">
                        <div className="p-2 bg-primary/10 rounded-lg text-primary">
                          {method.type === 'upi' ? <span className="font-bold">UPI</span> : <CreditCard size={20} />}
                        </div>
                        {method.is_default && <span className="bg-primary/20 text-primary text-[10px] font-bold px-2 py-1 rounded uppercase"><T>Default</T></span>}
                      </div>
                      <p className="text-white font-bold text-lg mb-1">{method.type === 'upi' ? details.upi : details.bank_name}</p>
                      <p className="text-gray-500 text-xs">{method.type === 'bank' ? `A/C: ****${details.acc_number.slice(-4)}` : 'UPI ID'}</p>
                    </div>
                    <div className="mt-6 flex justify-between gap-2">
                      {!method.is_default && (
                        <button 
                          onClick={async () => { await API.put(`/auth/payments/${method.id}/default`); fetchPayments(); }}
                          className="text-xs text-primary hover:underline font-bold"
                        >
                          <T>Set Default</T>
                        </button>
                      )}
                      <button 
                         onClick={async () => { if(window.confirm('Delete this payment method?')) { await API.delete(`/auth/payments/${method.id}`); fetchPayments(); } }}
                         className="text-xs text-red-500 hover:underline font-bold ml-auto"
                      >
                        <T>Remove</T>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Modal for adding payment */}
            {showPaymentModal && (
              <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                <div className="card-dark max-w-md w-full p-8 space-y-6">
                  <div className="flex justify-between items-center">
                    <h3 className="text-xl font-bold text-white"><T>Add Payment Method</T></h3>
                    <button onClick={() => setShowPaymentModal(false)}><X className="text-gray-500 hover:text-white" /></button>
                  </div>
                  <div className="flex gap-4 p-1 bg-dark-secondary rounded-xl">
                    <button 
                      className={`flex-1 py-2 rounded-lg font-bold text-sm transition-all ${paymentType === 'upi' ? 'bg-primary text-white' : 'text-gray-500'}`}
                      onClick={() => setPaymentType('upi')}
                    >UPI</button>
                    <button 
                      className={`flex-1 py-2 rounded-lg font-bold text-sm transition-all ${paymentType === 'bank' ? 'bg-primary text-white' : 'text-gray-500'}`}
                      onClick={() => setPaymentType('bank')}
                    >Bank Account</button>
                  </div>
                  <form onSubmit={handlePaymentAdd} className="space-y-4">
                    {paymentType === 'upi' ? (
                      <div>
                        <label className="text-xs font-bold text-gray-500 uppercase"><T>UPI ID</T></label>
                        <input className="input-dark w-full mt-1" placeholder="example@upi" required value={newPayment.upi} onChange={(e) => setNewPayment({...newPayment, upi: e.target.value})} />
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div>
                          <label className="text-xs font-bold text-gray-500 uppercase"><T>Bank Name</T></label>
                          <input className="input-dark w-full mt-1" required value={newPayment.bank_name} onChange={(e) => setNewPayment({...newPayment, bank_name: e.target.value})} />
                        </div>
                        <div>
                          <label className="text-xs font-bold text-gray-500 uppercase"><T>Account Number</T></label>
                          <input className="input-dark w-full mt-1" required value={newPayment.acc_number} onChange={(e) => setNewPayment({...newPayment, acc_number: e.target.value})} />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="text-xs font-bold text-gray-500 uppercase"><T>IFSC Code</T></label>
                            <input className="input-dark w-full mt-1" required value={newPayment.ifsc} onChange={(e) => setNewPayment({...newPayment, ifsc: e.target.value.toUpperCase()})} />
                          </div>
                          <div>
                            <label className="text-xs font-bold text-gray-500 uppercase"><T>Holder Name</T></label>
                            <input className="input-dark w-full mt-1" required value={newPayment.holder} onChange={(e) => setNewPayment({...newPayment, holder: e.target.value})} />
                          </div>
                        </div>
                      </div>
                    )}
                    <button type="submit" className="btn-green w-full py-3 font-bold mt-4">Add Payment Method</button>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab Content: Addresses */}
        {activeTab === 'address' && (
          <div className="space-y-6">
             <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold text-white flex items-center gap-2">
                <MapPin className="text-primary" /> <T>Delivery Addresses</T>
              </h3>
              <button onClick={() => setShowAddressModal(true)} className="btn-green flex items-center gap-2 py-2 px-4">
                <Plus size={16} /> <T>Add New Address</T>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {addresses.map((addr) => (
                <div key={addr.id} className="card-dark border-white/5 hover:border-primary/30 transition-all p-6 group">
                  <div className="flex justify-between items-start mb-4">
                    <div className="p-2 bg-primary/10 rounded-lg text-primary"><MapPin size={20} /></div>
                    {addr.is_default && <span className="bg-primary/20 text-primary text-[10px] font-bold px-2 py-1 rounded uppercase"><T>Default</T></span>}
                  </div>
                  <h4 className="text-white font-bold text-lg mb-1">{addr.full_name}</h4>
                  <p className="text-gray-400 text-sm leading-relaxed mb-4">
                    {addr.address_line1}, {addr.address_line2 && `${addr.address_line2}, `}{addr.city}, {addr.state} - {addr.pincode}
                  </p>
                  <p className="text-xs text-gray-500 font-bold mb-6 flex items-center gap-1">
                    <Phone size={12} /> {addr.phone}
                  </p>
                  <div className="flex gap-4 pt-4 border-t border-white/5">
                    {!addr.is_default && (
                      <button 
                        onClick={async () => { await API.put(`/auth/addresses/${addr.id}/default`); fetchAddresses(); }}
                        className="text-xs text-primary font-bold hover:underline"
                      >
                        <T>Set Default</T>
                      </button>
                    )}
                    <button 
                      onClick={() => {
                        setEditingAddressId(addr.id);
                        setNewAddress({ ...addr });
                        setShowAddressModal(true);
                      }}
                      className="text-xs text-gray-500 font-bold hover:text-white transition-colors"
                    >
                      <T>Edit</T>
                    </button>
                    <button 
                      onClick={async () => { if(window.confirm('Remove this address?')) { await API.delete(`/auth/addresses/${addr.id}`); fetchAddresses(); } }}
                      className="text-xs text-red-500 font-bold hover:underline ml-auto"
                    >
                      <T>Remove</T>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {showAddressModal && (
              <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                <div className="card-dark max-w-2xl w-full p-8 space-y-6 max-h-[90vh] overflow-y-auto">
                  <div className="flex justify-between items-center">
                    <h3 className="text-xl font-bold text-white"><T>Add New Address</T></h3>
                    <button onClick={() => setShowAddressModal(false)}><X className="text-gray-500 hover:text-white" /></button>
                  </div>
                  <form onSubmit={handleAddressSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="md:col-span-1">
                      <label className="text-xs font-bold text-gray-500 uppercase"><T>Full Name</T></label>
                      <input className="input-dark w-full mt-1" required value={newAddress.full_name} onChange={(e) => setNewAddress({...newAddress, full_name: e.target.value})} />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-gray-500 uppercase"><T>Phone Number</T></label>
                      <input className="input-dark w-full mt-1" required value={newAddress.phone} onChange={(e) => setNewAddress({...newAddress, phone: e.target.value})} />
                    </div>
                    <div className="md:col-span-2">
                      <label className="text-xs font-bold text-gray-500 uppercase"><T>Address Line 1</T></label>
                      <input className="input-dark w-full mt-1" required value={newAddress.address_line1} onChange={(e) => setNewAddress({...newAddress, address_line1: e.target.value})} />
                    </div>
                    <div className="md:col-span-2">
                      <label className="text-xs font-bold text-gray-500 uppercase"><T>Address Line 2 (Optional)</T></label>
                      <input className="input-dark w-full mt-1" value={newAddress.address_line2} onChange={(e) => setNewAddress({...newAddress, address_line2: e.target.value})} />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-gray-500 uppercase"><T>City</T></label>
                      <input className="input-dark w-full mt-1" required value={newAddress.city} onChange={(e) => setNewAddress({...newAddress, city: e.target.value})} />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-gray-500 uppercase"><T>State</T></label>
                      <input className="input-dark w-full mt-1" required value={newAddress.state} onChange={(e) => setNewAddress({...newAddress, state: e.target.value})} />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-gray-500 uppercase"><T>Pincode</T></label>
                      <input className="input-dark w-full mt-1" required value={newAddress.pincode} onChange={(e) => setNewAddress({...newAddress, pincode: e.target.value})} />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-gray-500 uppercase"><T>Landmark</T></label>
                      <input className="input-dark w-full mt-1" value={newAddress.landmark} onChange={(e) => setNewAddress({...newAddress, landmark: e.target.value})} />
                    </div>
                    
                    <div className="md:col-span-2 p-4 bg-primary/5 rounded-xl border border-primary/10">
                      <p className="text-xs text-primary font-bold flex items-center gap-2">
                        <span>📌</span> <T>Note: Delivery will be made only to the address marked as Default.</T>
                      </p>
                    </div>

                    <button type="submit" className="md:col-span-2 btn-green py-3 font-bold mt-4">
                      {editingAddressId ? <T>Update Address</T> : <T>Save Address</T>}
                    </button>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab Content: Notifications */}
        {activeTab === 'notifications' && (
          <div className="card-dark p-8">
            <h3 className="text-xl font-bold text-white flex items-center gap-2 mb-8">
              <Bell className="text-primary" /> <T>Notification Settings</T>
            </h3>
            <div className="space-y-6">
              {[
                { key: 'order_updates', label: <T>Order Updates</T>, desc: <T>Get notified about order status, delivery, and payments.</T> },
                { key: 'promotions', label: <T>Promotional Offers</T>, desc: <T>Stay updated on discounts, seasonal deals, and credits.</T> },
                { key: 'price_alerts', label: <T>Price Drop Alerts</T>, desc: <T>Know when products in your saved items drop in price.</T> },
                { key: 'new_products', label: <T>New Product Alerts</T>, desc: <T>Get notified when farmers in your area list new fresh produce.</T> },
                { key: 'ai_tips', label: <T>AI Advisor Tips</T>, desc: <T>Personalized tips from our Smart Agro AI on buying and health.</T> },
              ].map((item) => (
                <div key={item.key} className="flex items-center justify-between py-4 border-b border-white/5 last:border-0">
                  <div>
                    <h4 className="text-white font-bold mb-1">{item.label}</h4>
                    <p className="text-xs text-gray-500 max-w-md">{item.desc}</p>
                  </div>
                  <button 
                    onClick={() => toggleNotification(item.key)}
                    className={`w-12 h-6 rounded-full transition-all relative ${notifications[item.key] ? 'bg-primary' : 'bg-dark-secondary'}`}
                  >
                    <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${notifications[item.key] ? 'right-1' : 'left-1'}`}></div>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab Content: Security */}
        {activeTab === 'security' && (
          <div className="space-y-6">
            <div className="card-dark p-8">
              <h3 className="text-xl font-bold text-white flex items-center gap-2 mb-8">
                <Key className="text-primary" /> <T>Security Settings</T>
              </h3>
              <form onSubmit={handlePasswordChange} className="space-y-6 max-w-md">
                <div>
                  <label className="text-xs font-bold text-gray-500 uppercase"><T>Current Password</T></label>
                  <input 
                    type="password" 
                    className="input-dark w-full mt-1" 
                    required 
                    value={passwordForm.currentPassword} 
                    onChange={(e) => setPasswordForm({...passwordForm, currentPassword: e.target.value})} 
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-500 uppercase"><T>New Password</T></label>
                  <input 
                    type="password" 
                    className="input-dark w-full mt-1" 
                    required 
                    value={passwordForm.newPassword} 
                    onChange={(e) => setPasswordForm({...passwordForm, newPassword: e.target.value})} 
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-500 uppercase"><T>Confirm New Password</T></label>
                  <input 
                    type="password" 
                    className="input-dark w-full mt-1" 
                    required 
                    value={passwordForm.confirmPassword} 
                    onChange={(e) => setPasswordForm({...passwordForm, confirmPassword: e.target.value})} 
                  />
                </div>
                <button type="submit" className="btn-green px-8 py-2 font-bold">Update Password</button>
              </form>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="card-dark p-8 border-primary/10">
                <h4 className="text-white font-bold flex items-center gap-2 mb-4">
                  <Activity size={20} className="text-primary" /> <T>Login Activity</T>
                </h4>
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                    <div>
                      <p className="text-sm text-white font-bold"><T>Current Session</T></p>
                      <p className="text-[10px] text-gray-500">{new Date().toLocaleString()}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 opacity-60">
                    <div className="w-2 h-2 rounded-full bg-gray-600"></div>
                    <div>
                      <p className="text-sm text-white font-bold"><T>Last Login</T></p>
                      <p className="text-[10px] text-gray-500">{user?.last_login ? new Date(user.last_login).toLocaleString() : 'N/A'}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="card-dark p-8 border-red-500/10">
                <h4 className="text-red-500 font-bold flex items-center gap-2 mb-4">
                  <Trash size={20} /> <T>Delete Account</T>
                </h4>
                <p className="text-xs text-gray-500 mb-6 leading-relaxed">
                  <T>Once you delete your account, there is no going back. All your orders, reviews and settings will be permanently removed.</T>
                </p>
                <button onClick={handleDeleteAccount} className="px-6 py-2 bg-red-500/10 text-red-500 font-bold rounded-lg hover:bg-red-500 hover:text-white transition-all text-sm">
                  <T>Delete My Account</T>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ConsumerProfile;
