import { useState, useEffect } from 'react';
import { useTranslationContext } from '../context/TranslationContext';

export const useTranslate = (text) => {
  const { translate, currentLanguage, languageVersion } = useTranslationContext();
  const [translatedText, setTranslatedText] = useState(text);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const performTranslation = async () => {
      if (currentLanguage === 'en') {
        setTranslatedText(text);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const result = await translate(text);
        if (isMounted) {
          setTranslatedText(result);
        }
      } catch (err) {
        console.error('Translation hook error:', err);
        if (isMounted) setTranslatedText(text);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    performTranslation();

    return () => {
      isMounted = false;
    };
  }, [text, currentLanguage, languageVersion, translate]);

  return { translatedText, loading };
};

