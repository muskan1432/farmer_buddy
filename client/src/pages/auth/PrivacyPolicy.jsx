import React from 'react';
import { ShieldCheck } from 'lucide-react';
import T from '../../components/T';

const PrivacyPolicy = () => {
  return (
    <div className="min-h-screen bg-dark py-20 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="bg-dark-card border border-white/5 rounded-3xl p-8 md:p-12 shadow-2xl">
          <div className="flex items-center gap-4 mb-8">
            <div className="bg-primary/20 p-3 rounded-2xl">
              <ShieldCheck className="text-primary" size={32} />
            </div>
            <h1 className="text-4xl font-bold text-white">
              <T>Privacy Policy</T>
            </h1>
          </div>
          
          <div className="space-y-8 text-gray-400 leading-relaxed">
            <section>
              <h2 className="text-xl font-semibold text-white mb-4"><T>Data Collection</T></h2>
              <p>
                <T>We collect essential information such as your name, email address, and phone number primarily for account creation and to facilitate transactions between buyers and sellers on our platform.</T>
              </p>
            </section>
            
            <section>
              <h2 className="text-xl font-semibold text-white mb-4"><T>Data Usage</T></h2>
              <p>
                <T>Your data is used solely to enhance your experience on Smart Agro. We do not sell, rent, or trade your personal information with third parties for marketing purposes.</T>
              </p>
            </section>
            
            <section>
              <h2 className="text-xl font-semibold text-white mb-4"><T>Security</T></h2>
              <p>
                <T>Data is stored securely using industry-standard encryption and security protocols. We take your privacy seriously and implement robust measures to protect your information from unauthorized access.</T>
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicy;
