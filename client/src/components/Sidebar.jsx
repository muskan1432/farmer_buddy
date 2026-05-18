import React from 'react';
import {
  LayoutDashboard,
  ShoppingBag,
  ShoppingCart,
  Package,
  User,
  PlusCircle,
  Box,
  ClipboardList,
  MessageSquare,
  LogOut,
  Leaf
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import T from './T';


const Sidebar = ({ role }) => {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const consumerNav = [
    { name: <T>{t('nav.dashboard')}</T>, icon: <LayoutDashboard size={20} />, path: '/consumer/dashboard' },
    { name: <T>{t('nav.marketplace')}</T>, icon: <ShoppingBag size={20} />, path: '/marketplace' },
    { name: <T>{t('nav.myCart')}</T>, icon: <ShoppingCart size={20} />, path: '/cart' },
    { name: <T>{t('nav.myOrders')}</T>, icon: <Package size={20} />, path: '/my-orders' },
    { name: <T>{t('nav.aiAssistant')}</T>, icon: <MessageSquare size={20} />, path: '/ai-chat' },
    { name: <T>{t('nav.profile')}</T>, icon: <User size={20} />, path: '/profile' },
  ];

  const farmerNav = [
    { name: <T>{t('nav.dashboard')}</T>, icon: <LayoutDashboard size={20} />, path: '/farmer/dashboard' },
    { name: <T>{t('nav.addProduct')}</T>, icon: <PlusCircle size={20} />, path: '/farmer/add-product' },
    { name: <T>{t('nav.myProducts')}</T>, icon: <Box size={20} />, path: '/farmer/products' },
    { name: <T>{t('nav.orders')}</T>, icon: <ClipboardList size={20} />, path: '/farmer/orders' },
    { name: <T>{t('nav.godowns')}</T>, icon: <Package size={20} />, path: '/farmer/godowns' },
    { name: <T>{t('nav.aiAssistant')}</T>, icon: <MessageSquare size={20} />, path: '/ai-chat' },
    { name: <T>{t('nav.profile')}</T>, icon: <User size={20} />, path: '/farmer/profile' },
  ];

  const navItems = role === 'farmer' ? farmerNav : consumerNav;

  return (
    <aside className="w-64 bg-dark-card border-r border-white/5 flex flex-col h-screen sticky top-0 flex-shrink-0 overflow-y-auto">
      {/* Logo */}
      <div className="p-8">
        <Link to="/" className="flex items-center gap-3">
          <div className="bg-primary/20 p-2 rounded-xl">
            <Leaf className="text-primary" size={24} />
          </div>
          <span className="text-xl font-bold tracking-tight"><T>{t('common.appName')}</T></span>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-grow px-4">
        <ul className="space-y-2">
          {navItems.map((item) => (
            <li key={item.path}>
              <Link
                to={item.path}
                className={`flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-300 group ${location.pathname === item.path
                  ? 'bg-primary text-white shadow-lg shadow-primary/20'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
                  }`}
              >
                <span className={`${location.pathname === item.path ? 'text-white' : 'text-primary group-hover:scale-110 transition-transform'}`}>
                  {item.icon}
                </span>
                <span className="font-medium text-sm">{item.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {/* Footer / Logout */}
      <div className="p-6 mt-auto">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-4 px-4 py-3 rounded-xl text-gray-500 hover:text-red-500 hover:bg-red-500/5 transition-all group"
        >
          <LogOut size={20} className="group-hover:-translate-x-1 transition-transform" />
          <span className="font-medium text-sm"><T>{t('common.logout')}</T></span>
        </button>
      </div>
    </aside>
  );
};


export default Sidebar;
