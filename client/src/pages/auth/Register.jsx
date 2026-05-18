import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Leaf, UserPlus, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import API from '../../api';

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'consumer',
    area: '',
    phone: '',
    language_pref: 'english'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setError('Please enter a valid email address');
      setLoading(false);
      return;
    }

    // Terms validation
    if (!acceptedTerms) {
      setError('You must accept the Terms of Service to continue');
      setLoading(false);
      return;
    }

    try {
      const { data } = await API.post('/auth/register', formData);

      login(data.token, data.user);

      if (data.user.role === 'farmer') {
        navigate('/farmer/dashboard');
      } else {
        navigate('/consumer/dashboard');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-dark flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg">
        <div className="text-center mb-10">
          <Link to="/" className="inline-flex items-center gap-2 mb-4">
            <Leaf className="text-primary w-10 h-10" />
            <span className="text-3xl font-bold">Smart Agro</span>
          </Link>
          <h2 className="text-2xl font-bold text-white">Create your account</h2>
          <p className="text-gray-400">Join the direct trade revolution</p>
        </div>

        <div className="card-dark green-glow">
          <div className="flex bg-dark-secondary p-1 rounded-xl mb-8">
            <button
              type="button"
              className={`flex-1 py-2 rounded-lg font-semibold transition-all ${formData.role === 'consumer' ? 'bg-primary text-white' : 'text-gray-500'}`}
              onClick={() => setFormData({ ...formData, role: 'consumer' })}
            >
              Consumer
            </button>
            <button
              type="button"
              className={`flex-1 py-2 rounded-lg font-semibold transition-all ${formData.role === 'farmer' ? 'bg-primary text-white' : 'text-gray-500'}`}
              onClick={() => setFormData({ ...formData, role: 'farmer' })}
            >
              Farmer
            </button>
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-500 px-4 py-2 rounded-lg mb-6 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Full Name</label>
                <input name="name" type="text" required className="input-dark w-full" placeholder="John Doe" onChange={handleChange} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Email Address</label>
                <input name="email" type="email" required className="input-dark w-full" placeholder="john@example.com" onChange={handleChange} />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Password</label>
              <input name="password" type="password" required className="input-dark w-full" placeholder="••••••••" onChange={handleChange} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Area / Location</label>
                <input name="area" type="text" required className="input-dark w-full" placeholder="e.g. Mysuru" onChange={handleChange} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Phone Number</label>
                <input name="phone" type="tel" required className="input-dark w-full" placeholder="+91 00000 00000" onChange={handleChange} />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Language Preference</label>
              <select
                name="language_pref"
                className="input-dark w-full"
                onChange={handleChange}
                value={formData.language_pref}
              >
                <option value="english">English</option>
                <option value="hindi">Hindi</option>
                <option value="kannada">Kannada</option>
              </select>
            </div>

            <div className="flex items-start gap-3 py-2">
              <input
                type="checkbox"
                id="terms"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-1 accent-green-500 h-4 w-4 bg-dark-secondary border-white/10 rounded"
              />
              <label htmlFor="terms" className="text-sm text-gray-400 leading-snug">
                I agree to the{' '}
                <Link to="/terms" className="text-primary hover:underline font-medium">Terms of Service</Link>
                {' '}and{' '}
                <Link to="/privacy" className="text-primary hover:underline font-medium">Privacy Policy</Link>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-green w-full flex items-center justify-center gap-2 py-3 mt-6"
            >
              {loading ? <Loader2 className="animate-spin" size={20} /> : <UserPlus size={20} />}
              <span>Register as {formData.role === 'farmer' ? 'Farmer' : 'Consumer'}</span>
            </button>
          </form>

          <div className="mt-8 text-center text-sm">
            <span className="text-gray-500">Already have an account? </span>
            <Link to="/login" className="text-primary hover:underline font-semibold">Sign in</Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
