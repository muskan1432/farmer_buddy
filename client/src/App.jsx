import React from 'react';
import { Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { 
  Leaf, 
  Bell, 
  User, 
  UserCircle,
  Search, 
  Menu, 
  LayoutDashboard, 
  ShoppingBag, 
  Package, 
  Settings,
  ShoppingCart
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

// Components
import Sidebar from './components/Sidebar';
import LanguageToggle from './components/LanguageToggle';
import NotificationBell from './components/NotificationBell';
import T from './components/T';


// Pages
import Landing from './pages/auth/Landing';
import AIChat from './pages/shared/AIChat';
import Notifications from './pages/shared/Notifications';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import FarmerDashboard from './pages/farmer/FarmerDashboard';
import ConsumerDashboard from './pages/consumer/ConsumerDashboard';
import Marketplace from './pages/consumer/Marketplace';
import ProductPage from './pages/consumer/ProductPage';
import Cart from './pages/consumer/Cart';
import MyOrders from './pages/consumer/MyOrders';
import OrderManagement from './pages/farmer/OrderManagement';
import AddProduct from './pages/farmer/AddProduct';
import MyProducts from './pages/farmer/MyProducts';
import GodownManagement from './pages/farmer/GodownManagement';
import FarmerProfile from './pages/farmer/FarmerProfile';
import ConsumerProfile from './pages/consumer/ConsumerProfile';
import HelpCenter from './pages/auth/HelpCenter';
import PrivacyPolicy from './pages/auth/PrivacyPolicy';
import TermsOfService from './pages/auth/TermsOfService';
import PriceTrendsReport from './pages/farmer/PriceTrendsReport';

const ProtectedLayout = ({ children, role }) => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  if (loading) return <div className="min-h-screen bg-dark flex items-center justify-center text-primary font-bold tracking-widest animate-pulse">SMART AGRO...</div>;
  if (!user) return <Navigate to="/login" />;
  if (role && user.role !== role) return <Navigate to="/" />;

  return (
    <div className="flex min-h-screen bg-dark text-white font-sans selection:bg-primary/30">
      <Sidebar role={user.role} />
      <div className="flex-grow flex flex-col min-h-screen">
        {/* Top Header */}
        <header className="h-20 border-b border-white/5 flex items-center justify-between px-8 bg-dark/50 backdrop-blur-xl sticky top-0 z-40">
          <div className="flex items-center gap-4">
            <h2 className="text-xl font-bold text-white capitalize">
              <T>{window.location.pathname.split('/').pop()?.replace(/-/g, ' ') || 'Dashboard'}</T>
            </h2>

          </div>
          
          <div className="flex items-center gap-6">
            <LanguageToggle />
            <NotificationBell />
            <button 
              onClick={() => navigate(user?.role === 'farmer' ? '/farmer/profile' : '/profile')}
              className="h-10 w-10 rounded-xl bg-primary/20 flex items-center justify-center border border-primary/20 hover:bg-primary/30 transition-all active:scale-95 group"
            >
              <UserCircle size={24} className="text-primary group-hover:text-white transition-colors" />
            </button>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-grow p-8 overflow-y-auto scrollbar-hide">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

const App = () => {
  return (
    <div className="bg-dark text-white min-h-screen">
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/help" element={<HelpCenter />} />
        <Route path="/privacy" element={<PrivacyPolicy />} />
        <Route path="/terms" element={<TermsOfService />} />

        {/* Farmer Routes */}
        <Route path="/farmer" element={<ProtectedLayout role="farmer"><FarmerDashboard /></ProtectedLayout>} />
        <Route path="/farmer/dashboard" element={<ProtectedLayout role="farmer"><FarmerDashboard /></ProtectedLayout>} />
        <Route path="/farmer/add-product" element={<ProtectedLayout role="farmer"><AddProduct /></ProtectedLayout>} />
        <Route path="/farmer/products" element={<ProtectedLayout role="farmer"><MyProducts /></ProtectedLayout>} />
        <Route path="/farmer/orders" element={<ProtectedLayout role="farmer"><OrderManagement /></ProtectedLayout>} />
        <Route path="/farmer/godowns"      element={<ProtectedLayout role="farmer"><GodownManagement /></ProtectedLayout>} />
        <Route path="/farmer/profile"      element={<ProtectedLayout role="farmer"><FarmerProfile /></ProtectedLayout>} />
        <Route path="/farmer/price-trends" element={<ProtectedLayout role="farmer"><PriceTrendsReport /></ProtectedLayout>} />

        {/* Consumer Routes */}
        <Route path="/marketplace" element={<ProtectedLayout role="consumer"><Marketplace /></ProtectedLayout>} />
        <Route path="/dashboard" element={<ProtectedLayout role="consumer"><ConsumerDashboard /></ProtectedLayout>} />
        <Route path="/consumer/dashboard" element={<ProtectedLayout role="consumer"><ConsumerDashboard /></ProtectedLayout>} />
        <Route path="/products/:id" element={<ProtectedLayout role="consumer"><ProductPage /></ProtectedLayout>} />
        <Route path="/cart" element={<ProtectedLayout role="consumer"><Cart /></ProtectedLayout>} />
        <Route path="/my-orders" element={<ProtectedLayout role="consumer"><MyOrders /></ProtectedLayout>} />
        <Route path="/profile" element={<ProtectedLayout role="consumer"><ConsumerProfile /></ProtectedLayout>} />
        <Route path="/ai-chat" element={<ProtectedLayout><AIChat /></ProtectedLayout>} />
        <Route path="/notifications" element={<ProtectedLayout><Notifications /></ProtectedLayout>} />

        {/* Default Redirect */}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </div>
  );
};

export default App;
