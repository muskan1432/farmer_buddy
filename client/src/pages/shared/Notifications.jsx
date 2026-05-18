import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Bell, CheckCircle, Info, AlertTriangle, Trash2, Loader2, Sparkles } from 'lucide-react';
import T from '../../components/T';
import { useTranslationContext } from '../../context/TranslationContext';

const Notifications = () => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const { translate, currentLanguage, languageVersion } = useTranslationContext();
  const [displayNotifs, setDisplayNotifs] = useState([]);

  const fetchNotifications = async () => {
    try {
      const response = await fetch(`http://localhost:5000/api/notifications/${user.id}`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await response.json();
      setNotifications(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) fetchNotifications();
  }, [user]);

  useEffect(() => {
    const translateNotifs = async () => {
      if (currentLanguage === 'en') {
        setDisplayNotifs(notifications);
        return;
      }
      const translated = await Promise.all(notifications.map(async (n) => ({
        ...n,
        displayMessage: await translate(n.message)
      })));
      setDisplayNotifs(translated);
    };
    translateNotifs();
  }, [notifications, currentLanguage, languageVersion, translate]);

  const markAsRead = async (id) => {
    try {
      await fetch(`http://localhost:5000/api/notifications/${id}/read`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      setNotifications(notifications.map(n => n.id === id ? { ...n, is_read: 1 } : n));
    } catch (err) {
      console.error(err);
    }
  };

  const deleteNotification = async (id) => {
    try {
      await fetch(`http://localhost:5000/api/notifications/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      setNotifications(notifications.filter(n => n.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case 'order': return <CheckCircle size={20} className="text-primary" />;
      case 'alert': return <AlertTriangle size={20} className="text-amber-500" />;
      case 'promo': return <Sparkles size={20} className="text-secondary" />;
      default: return <Info size={20} className="text-blue-400" />;
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <Bell className="text-primary" /> <T>Notifications</T>
          </h1>
          <p className="text-gray-400 mt-1"><T>Stay updated with your orders and farm alerts.</T></p>
        </div>
        {notifications.length > 0 && (
          <button className="text-primary text-sm font-bold hover:underline"><T>Mark all as read</T></button>
        )}
      </header>

      {loading ? (
        <div className="py-20 flex justify-center"><Loader2 className="animate-spin text-primary w-10 h-10" /></div>
      ) : notifications.length === 0 ? (
        <div className="card-dark border-dashed border-2 border-white/10 py-20 text-center">
          <Bell className="text-gray-700 w-16 h-16 mx-auto mb-4 opacity-20" />
          <h3 className="text-xl font-bold text-white"><T>All caught up!</T></h3>
          <p className="text-gray-500 mt-2"><T>No new notifications at the moment.</T></p>
        </div>
      ) : (
        <div className="space-y-4">
          {displayNotifs.map((n) => (
            <div 
              key={n.id} 
              className={`card-dark flex gap-6 group hover:bg-white/[0.02] transition-all border-l-4 ${!n.is_read ? 'border-primary' : 'border-white/5 opacity-70'}`}
              onMouseEnter={() => !n.is_read && markAsRead(n.id)}
            >
              <div className="mt-1">{getIcon(n.type)}</div>
              <div className="flex-grow space-y-1">
                <div className="flex justify-between items-start">
                  <p className={`font-bold ${!n.is_read ? 'text-white' : 'text-gray-400'}`}>
                    {n.displayMessage || n.message}
                  </p>
                  <span className="text-[10px] text-gray-500 font-bold uppercase whitespace-nowrap ml-4">
                    {new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <p className="text-xs text-gray-500">{new Date(n.created_at).toLocaleDateString()}</p>
                  <button 
                    onClick={() => deleteNotification(n.id)}
                    className="p-2 text-gray-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Notifications;
