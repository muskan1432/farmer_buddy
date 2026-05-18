import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import axios from 'axios';

const TranslationContext = createContext();

export const TranslationProvider = ({ children }) => {
  const { i18n } = useTranslation();
  
  // Normalize language to 2-letter code (e.g., 'kn-IN' -> 'kn')
  const normalizeLang = (lang) => lang?.split('-')[0] || 'en';
  
  const [cache, setCache] = useState({});
  const [currentLanguage, setCurrentLanguage] = useState(normalizeLang(i18n.language));
  const [languageVersion, setLanguageVersion] = useState(0);

  // Queue for batching
  const queue = useRef([]);
  const batchTimeout = useRef(null);

  useEffect(() => {
    const normalized = normalizeLang(i18n.language);
    if (normalized !== currentLanguage) {
      setCache({}); // Clear cache on language change
      setCurrentLanguage(normalized);
      setLanguageVersion(prev => prev + 1);
    }
  }, [i18n.language, currentLanguage]);

  const processQueue = async () => {
    const currentQueue = [...queue.current];
    queue.current = [];
    batchTimeout.current = null;

    if (currentQueue.length === 0) return;

    const textsToTranslate = currentQueue.map(q => q.text);
    const targetLang = currentLanguage;

    try {
      const response = await axios.post('http://localhost:5000/api/translate', {
        texts: textsToTranslate,
        targetLanguage: targetLang
      });

      const translations = response.data.translations;
      
      const newCacheEntries = {};
      currentQueue.forEach((item, index) => {
        const translatedText = translations[index];
        const cacheKey = `${item.text}_${targetLang}`;
        newCacheEntries[cacheKey] = translatedText;
        item.resolve(translatedText);
      });

      setCache(prev => ({ ...prev, ...newCacheEntries }));
    } catch (error) {
      console.error('Batch translation error:', error);
      currentQueue.forEach(item => item.resolve(item.text)); // Fallback to original
    }
  };

  const translate = (text, targetLang = currentLanguage) => {
    if (!text) return Promise.resolve('');
    if (targetLang === 'en') return Promise.resolve(text);

    const cacheKey = `${text}_${targetLang}`;
    if (cache[cacheKey]) return Promise.resolve(cache[cacheKey]);

    return new Promise((resolve) => {
      queue.current.push({ text, resolve });

      if (!batchTimeout.current) {
        batchTimeout.current = setTimeout(processQueue, 50);
      }
    });
  };

  return (
    <TranslationContext.Provider value={{ translate, currentLanguage, languageVersion }}>
      {children}
    </TranslationContext.Provider>
  );
};

export const useTranslationContext = () => {
  const context = useContext(TranslationContext);
  if (!context) {
    throw new Error('useTranslationContext must be used within a TranslationProvider');
  }
  return context;
};


