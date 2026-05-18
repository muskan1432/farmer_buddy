import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import API from '../../api';
import { Package, IndianRupee, Layers, Calendar, Info, CheckCircle, Loader2, Globe, Image as ImageIcon, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import T from '../../components/T';
import { useTranslationContext } from '../../context/TranslationContext';

const AddProduct = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const { translate, currentLanguage, languageVersion } = useTranslationContext();

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    price: '',
    quantity: '',
    unit: 'kg',
    category: '',
    season: 'all',
    sourceLanguage: currentLanguage
  });

  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

  const [placeholders, setPlaceholders] = useState({
    name: 'e.g. Organic Wheat',
    quantity: 'Total stock in kg/pcs',
    category: 'e.g. Grains, Fruits, Spices'
  });

  // Sync source language with current language initially
  useEffect(() => {
    setFormData(prev => ({ ...prev, sourceLanguage: currentLanguage }));
  }, [currentLanguage]);

  useEffect(() => {
    const updatePlaceholders = async () => {
      if (currentLanguage === 'en') {
        setPlaceholders({
          name: 'e.g. Organic Wheat',
          quantity: 'Total stock in kg/pcs',
          category: 'e.g. Grains, Fruits, Spices'
        });
        return;
      }
      const translated = {
        name: await translate('e.g. Organic Wheat'),
        quantity: await translate('Total stock in kg/pcs'),
        category: await translate('e.g. Grains, Fruits, Spices')
      };
      setPlaceholders(translated);
    };
    updatePlaceholders();
  }, [currentLanguage, translate, languageVersion]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImage(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const removeImage = () => {
    setImage(null);
    setImagePreview(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setSuccess(false);

    const formDataToSend = new FormData();
    formDataToSend.append('name', formData.name);
    formDataToSend.append('price', formData.price);
    formDataToSend.append('quantity', formData.quantity);
    formDataToSend.append('unit', formData.unit);
    formDataToSend.append('category', formData.category);
    formDataToSend.append('season', formData.season);
    formDataToSend.append('sourceLanguage', formData.sourceLanguage);
    if (image) formDataToSend.append('image', image);

    try {
      await API.post('/products', formDataToSend);
      setSuccess(true);
      setTimeout(() => navigate('/farmer/products'), 2000);
    } catch (err) {
      console.error('Error adding product:', err);
      alert('Failed to list product. Please check all fields.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-white"><T>Add New Product</T></h1>
        <p className="text-gray-400 mt-1"><T>List your farm fresh produce on the marketplace.</T></p>
      </header>

      {/* Language Selector */}
      <div className="mb-8 p-4 bg-dark-secondary rounded-2xl border border-white/5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Globe className="text-primary" size={20} />
          <div>
            <p className="text-sm font-bold text-white"><T>Input Language</T></p>
            <p className="text-xs text-gray-500"><T>Tell us what language you are typing in</T></p>
          </div>
        </div>
        <select
          name="sourceLanguage"
          className="bg-dark border border-white/10 text-white rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-primary"
          value={formData.sourceLanguage}
          onChange={handleChange}
        >
          <option value="en">English</option>
          <option value="hi">Hindi (हिन्दी)</option>
          <option value="kn">Kannada (ಕನ್ನಡ)</option>
        </select>
      </div>

      {success ? (
        <div className="card-dark border-primary flex flex-col items-center justify-center py-12 text-center">
          <CheckCircle className="text-primary w-16 h-16 mb-4 animate-bounce" />
          <h2 className="text-2xl font-bold text-white"><T>Product Added!</T></h2>
          <p className="text-gray-400 mt-2"><T>Your product is now visible to consumers. Redirecting...</T></p>
        </div>
      ) : (
        <div className="card-dark green-glow">
          <form onSubmit={handleSubmit} className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Basic Info */}
              <div className="space-y-6">
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-300 mb-2">
                    <Package size={16} className="text-primary" /> <T>Product Name</T>
                  </label>
                  <input
                    name="name"
                    type="text"
                    required
                    className="input-dark w-full"
                    placeholder={placeholders.name}
                    value={formData.name}
                    onChange={handleChange}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="flex items-center gap-2 text-sm font-medium text-gray-300 mb-2">
                      <IndianRupee size={16} className="text-primary" /> <T>Price</T>
                    </label>
                    <input
                      name="price"
                      type="number"
                      required
                      className="input-dark w-full"
                      placeholder="0.00"
                      value={formData.price}
                      onChange={handleChange}
                    />
                  </div>
                  <div>
                    <label className="flex items-center gap-2 text-sm font-medium text-gray-300 mb-2">
                      <T>Unit</T>
                    </label>
                    <select name="unit" className="input-dark w-full" onChange={handleChange} value={formData.unit}>
                      <option value="kg"><T>per kg</T></option>
                      <option value="pc"><T>per piece</T></option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-300 mb-2">
                    <Layers size={16} className="text-primary" /> <T>Available Quantity</T>
                  </label>
                  <input
                    name="quantity"
                    type="number"
                    required
                    className="input-dark w-full"
                    placeholder={placeholders.quantity}
                    value={formData.quantity}
                    onChange={handleChange}
                  />
                </div>
              </div>

              {/* Categorization */}
              <div className="space-y-6">
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-300 mb-2">
                    <Info size={16} className="text-primary" /> <T>Category</T>
                  </label>
                  <input
                    name="category"
                    type="text"
                    required
                    className="input-dark w-full"
                    placeholder={placeholders.category}
                    value={formData.category}
                    onChange={handleChange}
                  />
                </div>

                <div>
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-300 mb-2">
                    <Calendar size={16} className="text-primary" /> <T>Harvesting Season</T>
                  </label>
                  <select name="season" className="input-dark w-full" onChange={handleChange} value={formData.season}>
                    <option value="all"><T>All Seasons</T></option>
                    <option value="kharif"><T>Kharif</T></option>
                    <option value="rabi"><T>Rabi</T></option>
                    <option value="zaid"><T>Zaid</T></option>
                  </select>
                </div>

                <div className="p-4 bg-primary/5 border border-primary/10 rounded-xl">
                  <h4 className="text-primary font-bold text-sm mb-2 flex items-center gap-2">
                    💡 <T>Pro Tip</T>
                  </h4>
                  <p className="text-xs text-gray-400 leading-relaxed">
                  </p>
                </div>

                {/* Image Upload */}
                <div className="pt-4">
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-300 mb-2">
                    <ImageIcon size={16} className="text-primary" /> <T>Product Image (optional)</T>
                  </label>
                  {!imagePreview ? (
                    <div className="relative group">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageChange}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                      />
                      <div className="border-2 border-dashed border-white/10 group-hover:border-primary/50 rounded-2xl p-8 transition-all flex flex-col items-center justify-center bg-white/5">
                        <ImageIcon size={32} className="text-gray-500 group-hover:text-primary mb-2" />
                        <p className="text-sm text-gray-400"><T>Click or drag to upload</T></p>
                        <p className="text-xs text-gray-500 mt-1"><T>PNG, JPG up to 5MB</T></p>
                      </div>
                    </div>
                  ) : (
                    <div className="relative rounded-2xl overflow-hidden border border-white/10 aspect-video bg-black/20">
                      <img src={imagePreview} alt="Preview" className="w-full h-full object-contain" />
                      <button
                        type="button"
                        onClick={removeImage}
                        className="absolute top-2 right-2 bg-red-500 p-1.5 rounded-full text-white hover:scale-110 transition-all shadow-lg"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-white/5 flex justify-end gap-4">
              <button
                type="button"
                onClick={() => navigate('/farmer/products')}
                className="px-6 py-2 rounded-lg text-gray-400 hover:text-white transition-colors"
              >
                <T>Cancel</T>
              </button>
              <button
                type="submit"
                disabled={loading}
                className="btn-green flex items-center gap-2 px-10"
              >
                {loading ? <Loader2 className="animate-spin" size={20} /> : null}
                <span><T>List Product</T></span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default AddProduct;
