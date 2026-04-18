import React from 'react';
import { Globe, ChevronDown } from 'lucide-react';
import { cn } from '../lib/utils';
import { LanguageCode, TRANSLATIONS } from '../translations';

interface LanguageSelectorProps {
  currentLanguage: { code: LanguageCode; name: string };
  languages: { code: LanguageCode; name: string }[];
  onSelect: (lang: { code: LanguageCode; name: string }) => void;
  className?: string;
}

export function LanguageSelector({ currentLanguage, languages, onSelect, className }: LanguageSelectorProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className={cn("relative z-50", className)} ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-all text-zinc-400 hover:text-white group",
          currentLanguage.code === 'ff-adlm' && "font-adlam"
        )}
      >
        <Globe className="w-4 h-4 group-hover:rotate-12 transition-transform" />
        <span className="text-xs font-bold tracking-wider uppercase">{currentLanguage.name}</span>
        <ChevronDown className={cn("w-3 h-3 transition-transform", isOpen && "rotate-180")} />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-48 bg-[#040a08]/90 border border-white/10 rounded-2xl shadow-2xl overflow-hidden backdrop-blur-3xl animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="py-1">
            {languages.map((lang) => (
              <button
                key={lang.code}
                onClick={() => {
                  onSelect(lang);
                  setIsOpen(false);
                }}
                className={cn(
                  "w-full flex items-center px-4 py-3 text-xs font-bold transition-colors text-left",
                  lang.code === 'ff-adlm' && "font-adlam",
                  currentLanguage.code === lang.code
                    ? "bg-emerald-500 text-black"
                    : "text-zinc-400 hover:bg-white/5 hover:text-white"
                )}
              >
                {lang.name}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
