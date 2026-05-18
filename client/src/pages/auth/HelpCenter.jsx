import React from 'react';
import { Mail, HelpCircle, MessageSquare, Clock, CheckCircle } from 'lucide-react';
import T from '../../components/T';

const HelpCenter = () => {
  const openGmailCompose = () => {
    window.open(
      'https://mail.google.com/mail/?view=cm&fs=1&to=supportsmartagro@gmail.com&su=Support Request - Smart Agro Marketplace',
      '_blank'
    );
  };

  const faqs = [
    { q: 'How do I list my products on the marketplace?', a: 'Go to Dashboard → Add Product and fill in the product details.' },
    { q: 'How are payments processed?', a: 'Payments are processed securely after order confirmation by the farmer.' },
    { q: 'How do I track my order?', a: 'Visit My Orders page to see real-time status updates on all your orders.' },
    { q: 'Can I cancel an order?', a: 'Orders can be cancelled before they are dispatched from the farmer.' },
  ];

  return (
    <div className="min-h-screen bg-dark py-20 px-4">
      <div className="max-w-3xl mx-auto space-y-8">
        {/* Header Card */}
        <div className="bg-dark-card border border-white/5 rounded-3xl p-8 md:p-12 shadow-2xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity">
            <HelpCircle size={120} className="text-primary" />
          </div>

          <div className="relative z-10">
            <h1 className="text-4xl font-bold text-white mb-4"><T>Help Center</T></h1>
            <h2 className="text-xl text-primary font-medium mb-8"><T>Need assistance?</T></h2>

            <p className="text-gray-400 text-lg mb-10 leading-relaxed">
              <T>Write to us at supportsmartagro@gmail.com and we'll get back to you within 24 hours.</T>
            </p>

            <div className="flex flex-wrap gap-4 items-center mb-6">
              {/* Gmail compose — no mailto: */}
              <button
                onClick={openGmailCompose}
                className="inline-flex items-center gap-3 bg-primary hover:bg-primary/90 text-white px-8 py-4 rounded-2xl font-bold transition-all transform hover:scale-105 shadow-lg shadow-primary/20"
              >
                <Mail size={20} />
                <T>Contact Support</T>
              </button>

              <div className="flex items-center gap-2 text-gray-500 text-sm">
                <Clock size={16} />
                <span>Response within 24 hours</span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-gray-600">
              <CheckCircle size={14} className="text-primary" />
              Opens Gmail compose window directly
            </div>
          </div>
        </div>

        {/* FAQ Section */}
        <div className="bg-dark-card border border-white/5 rounded-3xl p-8 shadow-xl">
          <h3 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
            <MessageSquare className="text-primary" size={24} />
            Frequently Asked Questions
          </h3>
          <div className="space-y-4">
            {faqs.map((faq, i) => (
              <div key={i} className="border border-white/5 rounded-xl p-5 hover:border-primary/20 transition-colors">
                <p className="text-white font-semibold mb-2">{faq.q}</p>
                <p className="text-gray-400 text-sm leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default HelpCenter;
