import React, { useRef, useEffect, useState } from 'react';
import { Send, Loader2, Sparkles, Layout, GraduationCap, Globe, User, Bot, ArrowRight, Mic, MicOff } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { Message } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { TRANSLATIONS } from '../translations';
import { transcribeAudio } from '../services/geminiService';

interface ChatProps {
  messages: Message[];
  input: string;
  setInput: (val: string) => void;
  onSend: () => void;
  isGenerating: boolean;
  generationStatus: string;
  selectedLanguage: string;
  languageCode: string;
  t: any;
}

const SUGGESTIONS = [
  { icon: Layout, label: "Dashboard", prompt: "Build a modern analytics dashboard with charts and a sidebar.", color: "text-blue-400", bg: "bg-blue-400/10" },
  { icon: GraduationCap, label: "Learning", prompt: "Create an educational app for learning new languages with quizzes.", color: "text-emerald-400", bg: "bg-emerald-400/10" },
  { icon: Globe, label: "Business", prompt: "Make a professional business landing page with a hero section and features.", color: "text-purple-400", bg: "bg-purple-400/10" },
];

export const Chat: React.FC<ChatProps> = ({ 
  messages, 
  input, 
  setInput, 
  onSend, 
  isGenerating,
  generationStatus,
  selectedLanguage,
  languageCode,
  t
}) => {
  const chatEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // Voice Input Logic (Gemini-powered for better African language support)
  const toggleListening = async () => {
    if (isListening) {
      mediaRecorderRef.current?.stop();
      setIsListening(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        
        // Convert blob to base64
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = async () => {
          const base64Audio = (reader.result as string).split(',')[1];
          setIsTranscribing(true);
          try {
            const transcript = await transcribeAudio(base64Audio, 'audio/webm', selectedLanguage);
            if (transcript) {
              setInput(input ? `${input} ${transcript}` : transcript);
            }
          } catch (error) {
            console.error('Transcription failed:', error);
          } finally {
            setIsTranscribing(false);
          }
        };

        // Stop all tracks to release the microphone
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsListening(true);
    } catch (error) {
      console.error('Error accessing microphone:', error);
      alert('Could not access microphone. Please check permissions.');
    }
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isGenerating, generationStatus]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [input]);

  const isEmpty = messages.length === 0 && !isGenerating;

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-transparent relative">
      {/* Background Glows */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="fula-glow w-[300px] h-[300px] bg-fula-green/10 -top-24 -left-24" />
        <div className="fula-glow w-[250px] h-[250px] bg-fula-indigo/5 bottom-0 -right-12" style={{ animationDelay: '3s' }} />
        <div className="fula-glow w-[200px] h-[200px] bg-fula-orange/5 top-1/3 right-0" style={{ animationDelay: '5s' }} />
        
        {/* Subtle Brand Watermark in Chat */}
        <div className="absolute bottom-12 right-12 opacity-[0.03] flex items-center gap-3">
          <Sparkles className="w-6 h-6 text-fula-sand" />
          <span className="text-xl font-bold tracking-[0.3em] uppercase text-fula-sand">GANDO</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar relative">
        <div className={cn(
          "max-w-4xl mx-auto w-full px-4 md:px-6 py-8 md:py-12 space-y-8",
          isEmpty ? "min-h-[calc(100vh-64px)] flex flex-col justify-center py-12 md:py-20" : ""
        )}>
          <AnimatePresence mode="popLayout">
            {isEmpty ? (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-12 text-center"
              >
                <div className="space-y-4">
                  <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 0.2, duration: 0.5 }}
                    className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-bold uppercase tracking-widest mb-4"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>{t.appName} {t.beta}</span>
                  </motion.div>
                  <h1 className={cn(
                    "text-5xl md:text-7xl font-bold tracking-tight text-white leading-[1.1]",
                    languageCode === 'ff-adlm' ? "font-adlam" : "font-display"
                  )}>
                    {languageCode === 'ff-adlm' ? (
                      t.chatWelcome
                    ) : (
                      <>
                        {t.chatWelcome.split('build')[0]} <span className="text-emerald-500">{t.chatWelcome.includes('build') ? 'build' : ''}</span> {t.chatWelcome.split('build')[1]}
                      </>
                    )}
                  </h1>
                  <p className={cn(
                    "text-zinc-500 text-lg md:text-xl max-w-2xl mx-auto font-medium",
                    languageCode === 'ff-adlm' && "font-adlam"
                  )}>
                    {t.chatSubtitle.replace('{language}', selectedLanguage)}
                  </p>
                </div>

                <div className="relative max-w-3xl mx-auto group">
                  <div className="absolute -inset-1 bg-gradient-to-r from-emerald-500/20 via-blue-500/20 to-purple-500/20 rounded-[2.5rem] blur-2xl opacity-50 group-focus-within:opacity-100 transition-opacity duration-700" />
                  <div className="relative bg-zinc-900/40 backdrop-blur-2xl border border-white/10 rounded-[2.5rem] p-3 shadow-2xl group-focus-within:border-emerald-500/50 transition-all duration-500 input-glow">
                    <textarea 
                      ref={textareaRef}
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          onSend();
                        }
                      }}
                      placeholder={t.chatPlaceholder.replace('{language}', selectedLanguage)}
                      className={cn(
                        "w-full bg-transparent border-none rounded-3xl p-6 pr-20 text-lg focus:outline-none focus:ring-0 transition-all resize-none min-h-[120px] text-zinc-100 placeholder:text-zinc-600 font-medium leading-relaxed",
                        languageCode === 'ff-adlm' && "font-adlam"
                      )}
                    />
                    <div className="absolute bottom-6 right-6 flex items-center gap-3">
                      <button
                        onClick={toggleListening}
                        className={cn(
                          "p-4 rounded-2xl transition-all shadow-2xl active:scale-95 group/mic relative overflow-hidden",
                          isListening 
                            ? "bg-red-500/20 text-red-400 border border-red-500/30 animate-pulse" 
                            : isTranscribing
                            ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 animate-spin"
                            : "bg-white/5 text-zinc-400 border border-white/5 hover:bg-white/10 hover:text-white"
                        )}
                      >
                        {isTranscribing ? <Loader2 className="w-5 h-5" /> : isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                      </button>
                      <button 
                        onClick={onSend}
                        disabled={!input.trim() || isGenerating}
                        className={cn(
                          "p-4 rounded-2xl transition-all shadow-2xl active:scale-95 group/btn relative overflow-hidden",
                          input.trim() && !isGenerating 
                            ? "bg-white text-black hover:bg-zinc-200" 
                            : "bg-white/5 text-zinc-600 cursor-not-allowed"
                        )}
                      >
                        <Send className={cn("w-5 h-5 transition-transform", input.trim() && "group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5")} />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full max-w-3xl mx-auto">
                  {[
                    { icon: Layout, label: t.suggestionDashboard, prompt: t.suggestionDashboardPrompt, color: "text-blue-400", bg: "bg-blue-400/10" },
                    { icon: GraduationCap, label: t.suggestionLearning, prompt: t.suggestionLearningPrompt, color: "text-emerald-400", bg: "bg-emerald-400/10" },
                    { icon: Globe, label: t.suggestionBusiness, prompt: t.suggestionBusinessPrompt, color: "text-purple-400", bg: "bg-purple-400/10" },
                  ].map((s, i) => (
                    <motion.button
                      key={i}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.4 + i * 0.1 }}
                      onClick={() => setInput(s.prompt)}
                      className="premium-card p-6 flex flex-col items-start text-left gap-4 group hover:bg-white/[0.03] hover:-translate-y-1"
                    >
                      <div className={cn("p-3 rounded-2xl transition-transform group-hover:scale-110", s.bg, s.color)}>
                        <s.icon className="w-6 h-6" />
                      </div>
                      <div className="space-y-1">
                        <h3 className={cn(
                          "text-sm font-bold text-white group-hover:text-emerald-400 transition-colors",
                          languageCode === 'ff-adlm' && "font-adlam"
                        )}>{s.label}</h3>
                        <p className={cn(
                          "text-xs text-zinc-500 line-clamp-2 leading-relaxed",
                          languageCode === 'ff-adlm' && "font-adlam"
                        )}>{s.prompt}</p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-zinc-700 group-hover:text-white transition-all group-hover:translate-x-1 ml-auto" />
                    </motion.button>
                  ))}
                </div>
              </motion.div>
            ) : (
              <div className="space-y-8">
                {messages.map((m, i) => (
                  <motion.div 
                    key={i}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={cn(
                      "flex gap-6",
                      m.role === 'user' ? "flex-row-reverse" : "flex-row"
                    )}
                  >
                    <div className={cn(
                      "w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0 mt-1 shadow-2xl border border-white/5",
                      m.role === 'user' ? "bg-[#040a08] text-[#C2B280]" : "bg-[#C2B280] text-[#040a08]"
                    )}>
                      {m.role === 'user' ? <User className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
                    </div>
                    
                    <div className={cn(
                      "max-w-[85%] p-6 rounded-[2rem] text-[15px] leading-relaxed shadow-2xl border transition-all",
                      m.role === 'user' 
                        ? "bg-[#C2B280] text-[#040a08] border-[#C2B280] rounded-tr-none font-medium" 
                        : "bg-[#040a08]/40 backdrop-blur-md border-white/5 text-zinc-200 rounded-tl-none",
                      languageCode === 'ff-adlm' && "font-adlam"
                    )}>
                      {m.role === 'assistant' ? (
                        <div className="prose prose-invert max-w-none">
                          <ReactMarkdown>{m.content}</ReactMarkdown>
                        </div>
                      ) : (
                        m.content
                      )}
                    </div>
                  </motion.div>
                ))}
                
                {isGenerating && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-start gap-6"
                  >
                    <div className="w-10 h-10 rounded-2xl bg-[#C2B280] text-[#040a08] flex items-center justify-center flex-shrink-0 mt-1 shadow-2xl animate-pulse">
                      <Bot className="w-5 h-5" />
                    </div>
                    <div className="bg-[#040a08]/40 backdrop-blur-md border border-white/5 p-6 rounded-[2rem] rounded-tl-none shadow-2xl min-w-[200px]">
                      <div className="flex items-center gap-4 text-[#C2B280]">
                        <div className="relative">
                          <Loader2 className="w-5 h-5 animate-spin" />
                          <div className="absolute inset-0 bg-[#C2B280]/20 blur-sm rounded-full animate-pulse" />
                        </div>
                        <span className={cn(
                          "text-[11px] font-bold tracking-[0.2em] uppercase",
                          languageCode === 'ff-adlm' && "font-adlam"
                        )}>
                          {generationStatus || t.generating}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                )}
              </div>
            )}
          </AnimatePresence>
          <div ref={chatEndRef} />
        </div>
      </div>

      {!isEmpty && (
        <div className="p-4 md:p-8 bg-gradient-to-t from-[#030303] via-[#030303] to-transparent">
          <div className="max-w-4xl mx-auto relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-emerald-500/20 via-blue-500/20 to-purple-500/20 rounded-[2rem] blur-2xl opacity-0 group-focus-within:opacity-100 transition-opacity duration-700" />
            
            <div className="relative bg-[#040a08]/60 backdrop-blur-3xl rounded-[2rem] p-2 flex flex-col gap-2 border border-white/10 shadow-2xl group-focus-within:border-[#C2B280]/30 transition-all duration-500">
              <textarea 
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    onSend();
                  }
                }}
                placeholder={t.chatPlaceholder.replace('{language}', selectedLanguage)}
                className="w-full bg-transparent border-none rounded-2xl p-4 pr-16 text-sm focus:outline-none focus:ring-0 transition-all resize-none h-24 text-zinc-100 placeholder:text-zinc-600 font-medium leading-relaxed"
              />
              
              <div className="flex items-center justify-between px-4 pb-2">
                <div className="flex items-center gap-2">
                  <button
                    onClick={toggleListening}
                    className={cn(
                      "p-2 rounded-xl transition-all",
                      isListening 
                        ? "bg-red-500/20 text-red-400 animate-pulse" 
                        : isTranscribing
                        ? "bg-fula-sand/20 text-fula-sand animate-spin"
                        : "bg-white/5 text-zinc-400 hover:bg-white/10 hover:text-white"
                    )}
                  >
                    {isTranscribing ? <Loader2 className="w-4 h-4" /> : isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  </button>
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.03] border border-white/5 hover:bg-white/[0.06] transition-colors cursor-default group/tag">
                    <Sparkles className="w-3.5 h-3.5 text-fula-sand group-hover/tag:scale-110 transition-transform" />
                    <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">{t.advanced}</span>
                  </div>
                  <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.03] border border-white/5">
                    <Globe className="w-3.5 h-3.5 text-blue-500" />
                    <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">{selectedLanguage}</span>
                  </div>
                </div>
                
                <button 
                  onClick={onSend}
                  disabled={!input.trim() || isGenerating}
                  className={cn(
                    "p-3 rounded-xl transition-all shadow-xl active:scale-95 group/btn overflow-hidden relative",
                    input.trim() && !isGenerating 
                      ? "bg-[#C2B280] text-[#040a08] hover:bg-[#D2C290]" 
                      : "bg-white/5 text-zinc-600 cursor-not-allowed"
                  )}
                >
                  {isGenerating ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className={cn("w-4 h-4 relative transition-transform", input.trim() && "group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5")} />
                  )}
                </button>
              </div>
            </div>
            
            <p className="text-center mt-4 text-[10px] text-zinc-600 font-bold uppercase tracking-[0.2em] opacity-50">
              {t.aiDisclaimer}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
