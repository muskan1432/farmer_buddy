import React from 'react';
import { Link } from 'react-router-dom';
import { Leaf, ArrowRight, Globe } from 'lucide-react';

const Landing = () => {
  return (
    <div className="min-h-screen bg-dark flex flex-col">
      {/* Top Navbar for Landing */}
      <nav className="p-6 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <Leaf className="text-primary w-8 h-8" />
          <span className="text-2xl font-bold tracking-tight">Smart Agro</span>
        </div>
        <div className="flex items-center gap-6">
          <button className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors">
            <Globe size={20} />
            <span>English</span>
          </button>
          <Link to="/login" className="text-gray-300 hover:text-white font-medium">Login</Link>
          <Link to="/register" className="btn-green">Get Started</Link>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="flex-grow flex items-center justify-center px-6">
        <div className="max-w-4xl text-center">
          <div className="inline-block px-4 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 mb-6 text-sm font-semibold tracking-wide uppercase">
            Direct Farm-to-Table Marketplace
          </div>
          <h1 className="text-6xl md:text-8xl font-extrabold mb-8 leading-tight">
            Connecting <span className="text-primary">Roots</span> to <span className="text-primary">Routes</span>
          </h1>
          <p className="text-xl text-gray-400 mb-12 max-w-2xl mx-auto leading-relaxed">
            Smart Agro Marketplace empowers Indian farmers to sell directly to consumers. 
            Fair trade, fresh produce, and smart AI advisory—all in one platform.
          </p>
          <div className="flex flex-col md:flex-row items-center justify-center gap-6">
            <Link to="/register" className="btn-green text-lg px-8 py-4 w-full md:w-auto flex items-center justify-center gap-2">
              Join as a Farmer <ArrowRight size={20} />
            </Link>
            <Link to="/marketplace" className="bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl px-8 py-4 text-lg font-semibold transition-all w-full md:w-auto">
              Browse Marketplace
            </Link>
          </div>
        </div>
      </main>

      {/* Bottom Footer */}
      <footer className="p-12 border-t border-white/5 mt-20">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-12 text-gray-500">
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center gap-2 mb-4 text-white">
              <Leaf className="text-primary" />
              <span className="text-xl font-bold">Smart Agro</span>
            </div>
            <p className="max-w-xs">Revolutionizing agriculture with direct trade and AI-driven insights.</p>
          </div>
          <div>
            <h4 className="text-white font-semibold mb-4">Platform</h4>
            <ul className="space-y-2">
              <li><Link to="/marketplace" className="hover:text-primary transition-colors">Marketplace</Link></li>
              <li><Link to="/ai-chat" className="hover:text-primary transition-colors">AI Advisor</Link></li>
              <li><Link to="/register" className="hover:text-primary transition-colors">For Farmers</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-white font-semibold mb-4">Support</h4>
            <ul className="space-y-2">
              <li><Link to="/help" className="hover:text-primary transition-colors">Help Center</Link></li>
              <li><Link to="/privacy" className="hover:text-primary transition-colors">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-primary transition-colors">Terms of Service</Link></li>
            </ul>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
