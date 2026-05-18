import React from 'react';
import { Globe, Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const LanguageToggle = () => {
  const { i18n } = useTranslation();

  const languages = [
    { code: 'en', name: 'English' },
    { code: 'hi', name: 'Hindi (हिन्दी)' },
    { code: 'kn', name: 'Kannada (ಕನ್ನಡ)' }
  ];

  const changeLanguage = (lang) => {
    i18n.changeLanguage(lang);
  };

  const normalizedCurrent = i18n.language?.split('-')[0] || 'en';
  const currentLanguage = languages.find(l => l.code === normalizedCurrent) || languages[0];


  return (
    <div className="relative group">
      <button className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-gray-400 hover:text-white transition-all text-sm font-medium">
        <Globe size={18} className="text-primary" />
        <span className="hidden sm:inline">{currentLanguage.name}</span>
      </button>

      <div className="absolute right-0 top-full mt-0 pt-2 w-48 bg-[#1a1a1a] border border-white/10 rounded-xl overflow-hidden shadow-2xl opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto transition-all z-[100]">
        <div className="p-2 space-y-1">
          {languages.map((lang) => (
            <button
              key={lang.code}
              onClick={() => changeLanguage(lang.code)}
              className={`w-full flex items-center justify-between px-3 py-2 text-sm rounded-lg transition-colors ${normalizedCurrent === lang.code
                ? 'bg-primary/10 text-primary'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
                }`}
            >
              <span>{lang.name}</span>
              {normalizedCurrent === lang.code && <Check size={14} />}
            </button>

          ))}
        </div>
      </div>
    </div>
  );
};

export default LanguageToggle;
