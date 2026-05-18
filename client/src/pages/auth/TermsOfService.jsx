import React from 'react';
import { FileText } from 'lucide-react';
import T from '../../components/T';

const TermsOfService = () => {
  return (
    <div className="min-h-screen bg-dark py-20 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="bg-dark-card border border-white/5 rounded-3xl p-8 md:p-12 shadow-2xl">
          <div className="flex items-center gap-4 mb-8">
            <div className="bg-primary/20 p-3 rounded-2xl">
              <FileText className="text-primary" size={32} />
            </div>
            <h1 className="text-4xl font-bold text-white">
              <T>Terms of Service</T>
            </h1>
          </div>
          
          <div className="space-y-8 text-gray-400 leading-relaxed">
            <section>
              <h2 className="text-xl font-semibold text-white mb-4"><T>Platform Usage</T></h2>
              <p>
                <T>The Smart Agro Marketplace platform is strictly for agricultural trade only. Any use of the platform for non-agricultural products or services is prohibited.</T>
              </p>
            </section>
            
            <section>
              <h2 className="text-xl font-semibold text-white mb-4"><T>User Responsibility</T></h2>
              <p>
                <T>Users must provide accurate and truthful information during registration and when listing products. Impersonation or fraudulent activities will lead to immediate account termination.</T>
              </p>
            </section>
            
            <section>
              <h2 className="text-xl font-semibold text-white mb-4"><T>Liability Disclaimer</T></h2>
              <p>
                <T>Smart Agro acts as a facilitator for agricultural trade and is not responsible for disputes between buyers and sellers. We encourage users to communicate clearly and verify details before finalizing transactions.</T>
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TermsOfService;
