import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ShoppingCart, Star, MapPin, User, Calendar, ShieldCheck, ChevronLeft, Loader2, ArrowRight, Leaf } from 'lucide-react';
import T from '../../components/T';
import { useTranslationContext } from '../../context/TranslationContext';

const ProductPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reviews, setReviews] = useState([]);
  const [quantity, setQuantity] = useState(1);
  const { translate, currentLanguage, languageVersion } = useTranslationContext();
  const [displayProduct, setDisplayProduct] = useState(null);
  const [displayReviews, setDisplayReviews] = useState([]);

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const pRes = await fetch(`http://localhost:5000/api/products/${id}`);
        const pData = await pRes.json();
        setProduct(pData);

        const rRes = await fetch(`http://localhost:5000/api/reviews/product/${id}`);
        const rData = await rRes.json();
        setReviews(rData.reviews);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [id]);

  useEffect(() => {
    const translateAll = async () => {
      if (!product) return;
      if (currentLanguage === 'en') {
        setDisplayProduct(product);
        setDisplayReviews(reviews);
        return;
      }

      const [translatedP, translatedR] = await Promise.all([
        (async () => ({
          ...product,
          displayName: await translate(product.name),
          displayCategory: await translate(product.category),
          displaySeason: await translate(product.season),
          displayFarmerName: await translate(product.farmer_name),
          displayFarmerArea: await translate(product.farmer_area),
          displayUnit: await translate(product.unit)
        }))(),
        Promise.all(reviews.map(async (r) => ({
          ...r,
          displayComment: await translate(r.comment)
        })))
      ]);

      setDisplayProduct(translatedP);
      setDisplayReviews(translatedR);
    };

    translateAll();
  }, [product, reviews, currentLanguage, languageVersion, translate]);

  const handleAddToCart = () => {
    alert(`${quantity} ${displayProduct?.displayUnit || product?.unit} of ${displayProduct?.displayName || product?.name} added to cart!`);
  };

  if (loading) return <div className="min-h-screen bg-dark flex items-center justify-center text-primary"><Loader2 className="animate-spin" /></div>;
  if (!product) return <div className="text-white text-center py-20"><T>Product not found.</T></div>;

  const dp = displayProduct || product;

  return (
    <div className="max-w-6xl mx-auto space-y-12">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors mb-4">
        <ChevronLeft size={20} /> <T>Back to Marketplace</T>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        {/* Image Placeholder */}
        <div className="aspect-square bg-dark-secondary rounded-3xl border border-white/5 flex items-center justify-center overflow-hidden relative group">
          <div className="absolute inset-0 bg-gradient-to-t from-dark/80 to-transparent opacity-60"></div>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-700 bg-dark-secondary">
            <Leaf size={64} className="opacity-20 mb-4" />
            <span className="text-sm font-bold uppercase tracking-widest opacity-20"><T>No Image Available</T></span>
          </div>
          <img 
            src={product.image_url || `https://images.unsplash.com/photo-1595841696662-508c04439275?q=80&w=800&auto=format&fit=crop`} 
            alt={dp.displayName || product.name} 
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 z-10"
            onError={(e) => { 
              e.target.style.display = 'none';
              e.target.parentElement.querySelector('.absolute').style.opacity = '1';
            }}
          />
          <div className="absolute top-6 left-6 flex gap-3">
             <span className="bg-primary text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-widest"><T>{dp.displayCategory || product.category}</T></span>
             <span className="bg-white/10 backdrop-blur-md text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-widest"><T>{dp.displaySeason || product.season}</T></span>
          </div>
        </div>

        {/* Product Details */}
        <div className="space-y-8">
          <div>
            <div className="flex items-center gap-2 text-amber-400 mb-2">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star key={s} size={16} fill={s <= Math.round(product.rating || 4) ? "currentColor" : "none"} />
              ))}
              <span className="text-gray-400 text-sm font-medium ml-2">({reviews.length} <T>reviews</T>)</span>
            </div>
            <h1 className="text-5xl font-extrabold text-white leading-tight mb-4">{dp.displayName || product.name}</h1>
            <p className="text-3xl font-bold text-primary">₹{product.price} <span className="text-lg text-gray-500 font-medium">/ <T>{dp.displayUnit || product.unit}</T></span></p>
          </div>

          <div className="card-dark bg-white/5 border-white/10 space-y-4">
            <div className="flex items-center gap-4 text-gray-300">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary"><User size={20} /></div>
              <div>
                <p className="text-xs text-gray-500 font-bold uppercase"><T>Sold By</T></p>
                <p className="font-bold text-white">{dp.displayFarmerName || product.farmer_name}</p>
              </div>
            </div>
            <div className="flex items-center gap-4 text-gray-300">
              <div className="w-10 h-10 rounded-full bg-blue-400/10 flex items-center justify-center text-blue-400"><MapPin size={20} /></div>
              <div>
                <p className="text-xs text-gray-500 font-bold uppercase"><T>Farmer Location</T></p>
                <p className="font-bold text-white">{dp.displayFarmerArea || product.farmer_area}</p>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="flex bg-dark-secondary rounded-xl p-1 border border-white/10">
                <button 
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="w-12 h-12 flex items-center justify-center text-xl text-gray-400 hover:text-white transition-colors"
                >
                  -
                </button>
                <input 
                  type="number" 
                  value={quantity} 
                  onChange={(e) => setQuantity(parseInt(e.target.value))}
                  className="bg-transparent w-16 text-center font-bold text-white outline-none"
                />
                <button 
                  onClick={() => setQuantity(Math.min(product.quantity, quantity + 1))}
                  className="w-12 h-12 flex items-center justify-center text-xl text-gray-400 hover:text-white transition-colors"
                >
                  +
                </button>
              </div>
              <p className="text-sm text-gray-500 font-medium">
                <T>Only</T> <span className="text-amber-400">{product.quantity} <T>{dp.displayUnit || product.unit}</T></span> <T>left in stock!</T>
              </p>
            </div>

            <button 
              onClick={handleAddToCart}
              className="btn-green w-full py-4 text-lg flex items-center justify-center gap-3 shadow-2xl shadow-primary/20"
            >
              <ShoppingCart size={24} /> <T>Add to Cart</T>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center gap-3 text-xs text-gray-500">
              <ShieldCheck className="text-primary" size={18} />
              <span><T>Quality Assured</T></span>
            </div>
            <div className="flex items-center gap-3 text-xs text-gray-500">
              <Calendar className="text-primary" size={18} />
              <span><T>Fresh Harvest</T></span>
            </div>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <section className="space-y-8 pt-12 border-t border-white/5">
        <h2 className="text-3xl font-bold text-white"><T>Customer Reviews</T></h2>
        {reviews.length === 0 ? (
          <p className="text-gray-500 italic"><T>No reviews yet for this product. Be the first to share your experience!</T></p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {displayReviews.map((rev) => (
              <div key={rev.id} className="card-dark border-white/5 hover:border-primary/20 transition-all">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-dark-secondary flex items-center justify-center text-gray-400 font-bold uppercase">
                      {rev.consumer_name?.charAt(0)}
                    </div>
                    <div>
                      <p className="text-white font-bold text-sm">{rev.consumer_name}</p>
                      <div className="flex items-center text-amber-400 gap-0.5">
                        {[1, 2, 3, 4, 5].map(s => <Star key={s} size={10} fill={s <= rev.rating ? "currentColor" : "none"} />)}
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] text-gray-600 font-bold uppercase">{new Date(rev.created_at).toLocaleDateString()}</span>
                </div>
                <p className="text-gray-400 text-sm leading-relaxed">{rev.displayComment || rev.comment}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default ProductPage;

