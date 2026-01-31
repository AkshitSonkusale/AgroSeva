'use client';

import { useLanguage } from '@/app/contexts/LanguageContext';
import { Globe } from 'lucide-react';

export default function LanguageSwitcher() {
  const { language, changeLanguage } = useLanguage();

  const languages = [
    { code: 'en', name: 'English', flag: '🇬🇧' },
    { code: 'hi', name: 'हिंदी', flag: '🇮🇳' },
    { code: 'te', name: 'తెలుగు', flag: '🇮🇳' }
  ];

  return (
    <div className="relative group">
      <button className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-100 transition-colors">
        <Globe className="w-5 h-5" />
        <span className="text-sm font-medium hidden md:inline">
          {languages.find(l => l.code === language)?.flag} {languages.find(l => l.code === language)?.name}
        </span>
        <span className="text-sm font-medium md:hidden">
          {languages.find(l => l.code === language)?.flag}
        </span>
      </button>

      <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
        {languages.map((lang) => (
          <button
            key={lang.code}
            onClick={() => changeLanguage(lang.code as any)}
            className={`w-full text-left px-4 py-3 hover:bg-gray-50 flex items-center gap-3 transition-colors first:rounded-t-lg last:rounded-b-lg ${
              language === lang.code ? 'bg-green-50 text-green-700' : 'text-gray-700'
            }`}
          >
            <span className="text-2xl">{lang.flag}</span>
            <span className="font-medium">{lang.name}</span>
            {language === lang.code && (
              <span className="ml-auto text-green-600">✓</span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}