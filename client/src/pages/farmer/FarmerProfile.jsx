import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { User, Mail, MapPin, Phone, Calendar, Shield, Edit2, Globe, Save, X, Camera, Loader2, CheckCircle, Eye, Trash2, Key, EyeOff } from 'lucide-react';
import T from '../../components/T';
import { useTranslationContext } from '../../context/TranslationContext';
import API from '../../api';

const FarmerProfile = () => {
  const { user, token, login, updateUser } = useAuth();
  const { translate, currentLanguage, languageVersion } = useTranslationContext();
  
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Password change state
  const [pwForm, setPwForm]       = useState({ current: '', next: '', confirm: '' });
  const [pwLoading, setPwLoading] = useState(false);
  const [pwMessage, setPwMessage] = useState({ type: '', text: '' });
  const [showPw, setShowPw]       = useState({ current: false, next: false, confirm: false });

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (pwForm.next.length < 6) return setPwMessage({ type: 'error', text: 'New password must be at least 6 characters.' });
    if (pwForm.next !== pwForm.confirm) return setPwMessage({ type: 'error', text: 'New passwords do not match.' });
    setPwLoading(true);
    setPwMessage({ type: '', text: '' });
    try {
      const { data } = await API.put('/auth/password', {
        currentPassword: pwForm.current,
        newPassword:     pwForm.next
      });
      setPwMessage({ type: 'success', text: data.message || 'Password changed successfully!' });
      setPwForm({ current: '', next: '', confirm: '' });
    } catch (err) {
      setPwMessage({ type: 'error', text: err.response?.data?.message || 'Failed to change password.' });
    } finally {
      setPwLoading(false);
    }
  };
  
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    area: user?.area || '',
    language_pref: user?.language_pref || 'english'
  });

  const [showPhotoMenu, setShowPhotoMenu] = useState(false);
  const menuRef = useRef(null);
  const fileInputRef = useRef(null);

  const [displayInfo, setDisplayInfo] = useState({
    name: user?.name,
    area: user?.area,
    lang: user?.language_pref
  });

  useEffect(() => {
    const updateDisplay = async () => {
      if (currentLanguage === 'en') {
        setDisplayInfo({ name: user?.name, area: user?.area, lang: user?.language_pref });
        return;
      }
      setDisplayInfo({
        name: await translate(user?.name),
        area: await translate(user?.area),
        lang: await translate(user?.language_pref)
      });
    };
    updateDisplay();
  }, [user, currentLanguage, languageVersion, translate]);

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
    formData.append('name', profileForm.name);
    formData.append('phone', profileForm.phone);
    formData.append('area', profileForm.area);
    formData.append('language_pref', profileForm.language_pref);

    try {
      const { data } = await API.put('/auth/profile', formData);
      login(token, data.user);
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

  const infoItems = [
    { label: <T>Full Name</T>, value: displayInfo.name, icon: <User size={18} />, key: 'name' },
    { label: <T>Email Address</T>, value: user?.email, icon: <Mail size={18} />, key: 'email', disabled: true },
    { label: <T>Primary Area</T>, value: displayInfo.area, icon: <MapPin size={18} />, key: 'area' },
    { label: <T>Phone Number</T>, value: user?.phone, icon: <Phone size={18} />, key: 'phone' },
    { label: <T>Preferred Language</T>, value: displayInfo.lang, icon: <Globe size={18} />, key: 'language_pref' },
    { label: <T>Member Since</T>, value: new Date(user?.created_at || Date.now()).toLocaleDateString(), icon: <Calendar size={18} />, key: 'since', disabled: true },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-8 px-4 py-8">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white"><T>Farmer Profile</T></h1>
          <p className="text-gray-400 mt-1"><T>Manage your farm identity and personal preferences.</T></p>
        </div>
        {!isEditing ? (
          <button onClick={() => setIsEditing(true)} className="btn-green flex items-center gap-2 py-2 px-6">
            <Edit2 size={16} /> <T>Edit Profile</T>
          </button>
        ) : (
          <div className="flex gap-2">
            <button onClick={() => setIsEditing(false)} className="bg-dark px-6 py-2 rounded-lg text-gray-400 hover:text-white font-bold transition-all border border-white/5">
              <T>Cancel</T>
            </button>
            <button onClick={handleProfileSubmit} disabled={loading} className="btn-green flex items-center gap-2 py-2 px-6 shadow-lg shadow-primary/20">
              {loading ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
              <T>Save Changes</T>
            </button>
          </div>
        )}
      </header>

      {message.text && (
        <div className={`p-4 rounded-xl flex items-center gap-3 font-bold ${message.type === 'success' ? 'bg-green-500/10 text-green-500 border border-green-500/20' : 'bg-red-500/10 text-red-500 border border-red-500/20'}`}>
          <CheckCircle size={20} />
          {message.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Profile Card */}
        <div className="card-dark flex flex-col items-center text-center py-12 green-glow relative group">
          <div 
            className="w-32 h-32 rounded-full bg-primary/20 border-4 border-primary/20 flex items-center justify-center text-primary text-5xl font-bold mb-6 relative cursor-pointer overflow-hidden"
            onClick={() => setShowPhotoMenu(!showPhotoMenu)}
          >
            {user?.profile_picture ? (
              <img src={user.profile_picture} className="w-full h-full rounded-full object-cover" alt="Profile" />
            ) : (
              user?.name?.charAt(0).toUpperCase()
            )}
            <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <Camera className="text-white" size={32} />
            </div>
          </div>

          {/* Photo Options Menu */}
          {showPhotoMenu && (
            <div 
              ref={menuRef}
              className="absolute top-44 left-1/2 -translate-x-1/2 w-48 bg-dark-card border border-white/10 rounded-xl shadow-2xl z-50 overflow-hidden"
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

          <h2 className="text-2xl font-bold text-white mb-2">{user?.name}</h2>
          <div className="flex items-center gap-2 bg-primary/10 px-3 py-1 rounded-full border border-primary/20">
            <CheckCircle size={14} className="text-primary" />
            <span className="text-primary font-bold text-[10px] uppercase tracking-widest"><T>Verified Farmer</T></span>
          </div>
          
          <div className="mt-10 w-full space-y-4 px-6">
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-500"><T>Farmer Trust Score</T></span>
              <span className="text-primary font-bold">98/100</span>
            </div>
            <div className="h-1.5 bg-dark rounded-full overflow-hidden">
              <div className="h-full bg-primary" style={{ width: '98%' }}></div>
            </div>
            <p className="text-[10px] text-gray-600 italic"><T>Based on marketplace history and delivery speed.</T></p>
          </div>
        </div>

        {/* Detailed Info */}
        <div className="lg:col-span-2 space-y-6">
          <div className="card-dark p-8">
            <h3 className="text-lg font-bold text-white border-b border-white/5 pb-4 mb-8 flex items-center gap-2">
              <User className="text-primary" size={20} /> <T>Personal Details</T>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8">
              {infoItems.map((item, i) => (
                <div key={i} className="space-y-2">
                  <div className="flex items-center gap-2 text-gray-500 text-xs font-bold uppercase tracking-widest">
                    {item.icon}
                    <span>{item.label}</span>
                  </div>
                  {isEditing && !item.disabled ? (
                    item.key === 'language_pref' ? (
                      <select 
                        className="input-dark w-full"
                        value={profileForm.language_pref}
                        onChange={(e) => setProfileForm({...profileForm, language_pref: e.target.value})}
                      >
                        <option value="english">English</option>
                        <option value="hindi">Hindi</option>
                        <option value="kannada">Kannada</option>
                      </select>
                    ) : (
                      <input 
                        className="input-dark w-full"
                        value={profileForm[item.key]}
                        onChange={(e) => setProfileForm({...profileForm, [item.key]: e.target.value})}
                      />
                    )
                  ) : (
                    <p className="text-white font-medium text-lg leading-relaxed">{item.value || 'N/A'}</p>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="card-dark bg-primary/5 border-primary/20 p-6 flex gap-4">
            <Shield className="text-primary flex-shrink-0" size={24} />
            <div>
              <h4 className="text-white font-bold mb-1"><T>Security Status: Fully Protected</T></h4>
              <p className="text-sm text-gray-400 leading-relaxed"><T>Your farm location and contact details are encrypted. Only authorized consumers can view them after a confirmed order placement.</T></p>
            </div>
          </div>

          {/* ── Change Password ───────────────────────────────────────── */}
          <div className="card-dark p-8">
            <h3 className="text-lg font-bold text-white border-b border-white/5 pb-4 mb-6 flex items-center gap-2">
              <Key className="text-primary" size={20} /> <T>Change Password</T>
            </h3>

            {pwMessage.text && (
              <div className={`mb-5 p-3 rounded-xl flex items-center gap-3 text-sm font-semibold
                ${pwMessage.type === 'success'
                  ? 'bg-green-500/10 text-green-400 border border-green-500/20'
                  : 'bg-red-500/10 text-red-400 border border-red-500/20'}`}>
                <CheckCircle size={16} />{pwMessage.text}
              </div>
            )}

            <form onSubmit={handlePasswordChange} className="space-y-4">
              {[
                { label: 'Current Password', key: 'current' },
                { label: 'New Password',     key: 'next'    },
                { label: 'Confirm New Password', key: 'confirm' }
              ].map(f => (
                <div key={f.key}>
                  <label className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-1 block">{f.label}</label>
                  <div className="relative">
                    <input
                      type={showPw[f.key] ? 'text' : 'password'}
                      required
                      className="input-dark w-full pr-10"
                      value={pwForm[f.key]}
                      onChange={e => setPwForm({ ...pwForm, [f.key]: e.target.value })}
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw(s => ({ ...s, [f.key]: !s[f.key] }))}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition-colors"
                    >
                      {showPw[f.key] ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
              ))}
              <button
                type="submit"
                disabled={pwLoading}
                className="btn-green w-full py-2.5 flex items-center justify-center gap-2 mt-2"
              >
                {pwLoading ? <Loader2 size={16} className="animate-spin" /> : <Key size={16} />}
                <T>Update Password</T>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FarmerProfile;
