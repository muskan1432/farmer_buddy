import React, { useState, useRef, useEffect } from 'react';
import { Send, Image as ImageIcon, Bot, User, Loader2, Camera, AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import T from '../../components/T';
import { useTranslationContext } from '../../context/TranslationContext';

const AIChat = () => {
  const { user } = useAuth();
  const { translate, currentLanguage, languageVersion } = useTranslationContext();

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);

  const BASE_URL = 'http://localhost:5002/api/chat';

  // Initialize welcome message
  useEffect(() => {
    const initChat = async () => {
      const welcomeText = `Hello ${user?.name || 'there'}! I am your Smart Agro Advisor. You can ask me questions or upload an image of your crop for a disease diagnosis.`;
      const translatedWelcome = await translate(welcomeText);
      setMessages([{ role: 'ai', type: 'text', content: translatedWelcome }]);
    };
    if (messages.length === 0) initChat();
  }, [user, translate, languageVersion]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedImage(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if ((!input.trim() && !selectedImage) || loading) return;

    setLoading(true);

    try {
      if (selectedImage) {
        // Handle Image Diagnosis
        const userMsg = { role: 'user', type: 'image', content: previewUrl };
        setMessages(prev => [...prev, userMsg]);

        const formData = new FormData();
        formData.append('image', selectedImage);

        setSelectedImage(null);
        setPreviewUrl(null);

        const response = await fetch(`${BASE_URL}/image`, {
          method: 'POST',
          body: formData
        });
        const data = await response.json();

        if (data.error) {
          setMessages(prev => [...prev, { role: 'ai', type: 'error', content: data.error }]);
        } else {
          setMessages(prev => [...prev, { role: 'ai', type: 'diagnosis', content: data }]);
        }
      } else {
        // Handle Text Chat
        const originalInput = input;
        setMessages(prev => [...prev, { role: 'user', type: 'text', content: originalInput }]);
        setInput('');

        let englishMessage = originalInput;
        if (currentLanguage !== 'en') {
          englishMessage = await translate(originalInput, 'en');
        }

        const response = await fetch(`${BASE_URL}/text`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: englishMessage, user_role: user?.role })
        });
        const data = await response.json();

        let aiResponse = data.response || data.error || "No response from AI service.";
        if (currentLanguage !== 'en') {
          aiResponse = await translate(aiResponse, currentLanguage);
        }

        setMessages(prev => [...prev, { role: 'ai', type: 'text', content: aiResponse }]);
      }
    } catch (err) {
      setMessages(prev => [...prev, { role: 'ai', type: 'error', content: "Connection error. Please ensure the ML service is running on port 5002." }]);
    } finally {
      setLoading(false);
    }
  };

  const DiagnosisCard = ({ data }) => {
    const score = data.health_score || 0;
    const getScoreColor = () => {
      if (score > 70) return 'text-green-400 border-green-400/30 bg-green-400/10';
      if (score > 40) return 'text-yellow-400 border-yellow-400/30 bg-yellow-400/10';
      return 'text-red-400 border-red-400/30 bg-red-400/10';
    };

    return (
      <div className="w-full max-w-md bg-dark-card border border-white/10 rounded-2xl overflow-hidden shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className={`p-4 border-b border-white/5 flex items-center justify-between ${getScoreColor()}`}>
          <div className="flex items-center gap-2 font-bold uppercase tracking-wider text-xs">
            <CheckCircle2 size={16} /> <T>Diagnosis Results</T>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs opacity-70"><T>Health Score</T>:</span>
            <span className="text-xl font-black">{score}%</span>
          </div>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-[10px] text-gray-500 uppercase font-bold tracking-widest mb-1"><T>Crop Type</T></p>
              <p className="text-white font-medium text-sm">{data.crop_type || 'Unknown'}</p>
            </div>
            <div>
              <p className="text-[10px] text-gray-500 uppercase font-bold tracking-widest mb-1"><T>Disease</T></p>
              <p className={`font-bold text-sm ${data.is_diseased ? 'text-red-400' : 'text-green-400'}`}>
                {data.disease || 'Healthy'}
              </p>
            </div>
          </div>

          <div>
            <p className="text-[10px] text-gray-500 uppercase font-bold tracking-widest mb-1"><T>Treatment Plan</T></p>
            <p className="text-gray-300 text-xs leading-relaxed italic">"{data.treatment}"</p>
          </div>

          <div className="bg-white/5 p-3 rounded-xl border border-white/5">
            <p className="text-[10px] text-primary uppercase font-bold tracking-widest mb-2 flex items-center gap-2">
              <Info size={12} /> <T>Action Plan</T>
            </p>
            <ul className="text-[11px] text-gray-400 space-y-1">
              {(Array.isArray(data.action_plan) ? data.action_plan : (data.action_plan || '').split('\n').filter(Boolean)).map((step, idx) => (
                <li key={idx} className="flex gap-2">
                  <span className="text-primary">•</span> {step}
                </li>
              ))}
            </ul>
          </div>

          <div className="flex items-center justify-between pt-2">
            <div className="text-center">
              <p className="text-[9px] text-gray-500 uppercase font-bold tracking-widest"><T>Severity</T></p>
              <p className="text-xs text-white">{data.severity || 'N/A'}</p>
            </div>
            <div className="text-center">
              <p className="text-[9px] text-gray-500 uppercase font-bold tracking-widest"><T>Recovery</T></p>
              <p className="text-xs text-white">{data.recovery_time || 'N/A'}</p>
            </div>
            <div className="text-center">
              <p className="text-[9px] text-gray-500 uppercase font-bold tracking-widest"><T>Yield Impact</T></p>
              <p className="text-xs text-white">{data.yield_impact || 'N/A'}</p>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-[calc(100vh-6rem)] max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-4 px-4">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-3">
            <div className="w-10 h-10 bg-primary/20 rounded-full flex items-center justify-center border border-primary/30">
              <Bot className="text-primary" size={24} />
            </div>
            <span className="bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent italic">
              AGRO<span className="text-primary not-italic">CONNECT</span> AI
            </span>
          </h1>
        </div>
        <div className="flex items-center gap-2 text-[10px] text-gray-500 uppercase tracking-widest font-bold bg-dark-card px-3 py-1.5 rounded-full border border-white/5">
          <div className="w-2 h-2 bg-primary rounded-full animate-pulse"></div>
          <T>System Online</T>
        </div>
      </div>

      <div className="flex-grow flex flex-col bg-black/40 rounded-3xl border border-white/5 overflow-hidden backdrop-blur-xl shadow-2xl relative">
        <div className="flex-grow overflow-y-auto p-6 space-y-6 custom-scrollbar">
          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`flex gap-3 max-w-[85%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 border ${msg.role === 'user'
                    ? 'bg-primary border-primary/20 text-black font-bold text-xs'
                    : 'bg-dark-card border-white/10 text-primary'
                  }`}>
                  {msg.role === 'user' ? user?.name?.charAt(0).toUpperCase() || <User size={14} /> : <Bot size={14} />}
                </div>

                <div className="flex flex-col gap-1">
                  {msg.type === 'text' && (
                    <div className={`p-4 rounded-2xl text-sm leading-relaxed shadow-lg ${msg.role === 'user'
                        ? 'bg-primary text-black rounded-tr-none font-medium'
                        : 'bg-dark-card text-gray-200 border border-white/10 rounded-tl-none'
                      }`}>
                      {msg.content}
                    </div>
                  )}

                  {msg.type === 'image' && (
                    <div className="rounded-2xl overflow-hidden border-2 border-primary/50 shadow-2xl">
                      <img src={msg.content} alt="Upload" className="max-w-[200px] h-auto" />
                    </div>
                  )}

                  {msg.type === 'diagnosis' && <DiagnosisCard data={msg.content} />}

                  {msg.type === 'error' && (
                    <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2">
                      <AlertCircle size={14} /> {msg.content}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="flex gap-3 items-center">
                <div className="w-8 h-8 rounded-full bg-dark-card border border-white/10 flex items-center justify-center">
                  <Bot size={14} className="text-primary animate-spin" />
                </div>
                <div className="bg-dark-card/50 px-4 py-2 rounded-full border border-white/5">
                  <div className="flex gap-1">
                    <div className="w-1.5 h-1.5 bg-primary/60 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                    <div className="w-1.5 h-1.5 bg-primary/60 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                    <div className="w-1.5 h-1.5 bg-primary/60 rounded-full animate-bounce"></div>
                  </div>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 bg-dark-card/80 border-t border-white/10 backdrop-blur-md">
          {previewUrl && (
            <div className="mb-4 relative w-20 h-20 group">
              <img src={previewUrl} className="w-full h-full object-cover rounded-xl border border-primary/50" />
              <button
                onClick={() => { setSelectedImage(null); setPreviewUrl(null); }}
                className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-lg hover:scale-110 transition-transform"
              >
                <AlertCircle size={12} className="rotate-45" />
              </button>
            </div>
          )}

          <form onSubmit={handleSend} className="flex gap-3 items-end">
            <div className="flex-grow relative">
              <input
                type="text"
                className="w-full bg-black/40 border border-white/10 rounded-2xl py-3 pl-4 pr-12 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-primary/50 transition-colors"
                placeholder={loading ? "AI is processing..." : "Type a message..."}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={loading}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-primary transition-colors"
                disabled={loading}
              >
                <Camera size={20} />
              </button>
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept="image/*"
                onChange={handleImageSelect}
              />
            </div>

            <button
              type="submit"
              disabled={loading || (!input.trim() && !selectedImage)}
              className="bg-primary hover:bg-primary-dark text-black p-3 rounded-2xl transition-all active:scale-95 disabled:opacity-50 disabled:grayscale"
            >
              {loading ? <Loader2 className="animate-spin" size={22} /> : <Send size={22} />}
            </button>
          </form>

          <div className="mt-3 text-[10px] text-gray-600 text-center uppercase tracking-[0.2em] font-black">
            <T>AI Guidance for Sustainable Agriculture</T>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIChat;
