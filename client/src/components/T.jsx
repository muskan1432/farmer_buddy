import React from 'react';
import { useTranslate } from '../hooks/useTranslate';

/**
 * Universal Translation Component
 * Usage: <T>Hello World</T>
 * Automatically translates its children text to the current language.
 */
const T = ({ children }) => {
  // If children is not a string, just render it
  if (typeof children !== 'string') {
    return <>{children}</>;
  }

  const { translatedText, loading } = useTranslate(children);

  return (
    <span className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
      {translatedText || children}
    </span>
  );
};

export default T;

