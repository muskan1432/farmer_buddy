import React from 'react';
import { ShoppingCart, Star, MapPin, Heart, Leaf } from 'lucide-react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import T from './T';

const ProductCard = ({ product }) => {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -5 }}
      className="card-dark group overflow-hidden flex flex-col h-full"
    >
      {/* Product Image */}
      <div className="aspect-[4/3] bg-dark-secondary relative overflow-hidden rounded-xl mb-4 flex items-center justify-center">
        <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-700 bg-dark-secondary">
          <Leaf size={48} className="opacity-20 mb-2" />
          <span className="text-[10px] font-bold uppercase tracking-widest opacity-20"><T>No Image</T></span>
        </div>
        <img 
          src={product.image_url || `https://images.unsplash.com/photo-1595841696662-508c04439275?q=80&w=400&auto=format&fit=crop`} 
          alt={product.name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110 z-10"
          onError={(e) => { 
            e.target.style.display = 'none';
            e.target.parentElement.querySelector('.absolute').style.opacity = '1';
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-dark/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
        <button className="absolute top-3 right-3 p-2 rounded-full bg-dark/40 backdrop-blur-md text-white hover:text-red-400 transition-colors">
          <Heart size={16} />
        </button>
        <div className="absolute bottom-3 left-3 flex gap-2">
          <span className="bg-primary/20 backdrop-blur-md text-primary text-[10px] font-bold px-2 py-1 rounded uppercase tracking-wider">
            <T>{product.category}</T>
          </span>
        </div>
      </div>

      {/* Info */}
      <div className="flex flex-col flex-grow">
        <div className="flex justify-between items-start mb-2">
          <Link to={`/products/${product.id}`}>
            <h4 className="text-lg font-bold text-white group-hover:text-primary transition-colors line-clamp-1">
              <T>{product.name}</T>
            </h4>
          </Link>
          <div className="flex items-center gap-1 text-amber-400">
            <Star size={14} fill="currentColor" />
            <span className="text-sm font-bold">{product.rating || '4.5'}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 text-gray-500 text-xs mb-4 font-medium">
          <MapPin size={12} className="text-primary" />
          <span><T>{product.farmer_area || product.area}</T></span>
          <span className="w-1 h-1 rounded-full bg-gray-700"></span>
          <span className="capitalize"><T>{product.season}</T></span>
        </div>

        <div className="mt-auto pt-4 border-t border-white/5 flex items-center justify-between">
          <div>
            <p className="text-2xl font-black text-white leading-none">₹{product.price}</p>
            <p className="text-[10px] text-gray-500 font-bold uppercase mt-1"><T>per</T> <T>{product.unit}</T></p>
          </div>
          <button className="bg-primary/10 text-primary hover:bg-primary hover:text-white p-3 rounded-xl transition-all shadow-lg shadow-primary/10">
            <ShoppingCart size={20} />
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export default ProductCard;

