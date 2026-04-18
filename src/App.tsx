import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  History, 
  LogOut, 
  ChevronRight, 
  ChevronLeft,
  Sparkles,
  Loader2,
  Trash2,
  ExternalLink,
  Eye,
  Code as CodeIcon,
  Rocket,
  Share2,
  Download,
  Menu,
  ArrowRight,
  AlertTriangle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from './contexts/AuthContext';
import { 
  collection, 
  addDoc, 
  updateDoc, 
  doc, 
  query, 
  where, 
  onSnapshot, 
  orderBy, 
  deleteDoc,
  db,
  serverTimestamp,
  handleFirestoreError,
  OperationType
} from './firebase';
import { Project, Message } from './types';
import { generateProject, editProject } from './services/geminiService';
import { Chat } from './components/Chat';
import { Preview } from './components/Preview';
import { CodeEditor } from './components/CodeEditor';
import { LanguageSelector } from './components/LanguageSelector';
import { cn } from './lib/utils';
import { TRANSLATIONS, LanguageCode } from './translations';

const AFRICAN_LANGUAGES: { code: LanguageCode; name: string }[] = [
  { code: 'ff-adlm', name: '𞤆𞤓𞤂𞤀𞥄𞤈 (𞤀𞤁𞤂𞤀𞤃)' },
  { code: 'en', name: 'ENGLISH' },
  { code: 'fr', name: 'FRANÇAIS' }
];

export default function App() {
  const { user, loading, error: authContextError, signIn, signInWithEmail, signUpWithEmail, logout } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMode, setAuthMode] = useState<'login' | 'signup' | 'google'>('google');
  const [authError, setAuthError] = useState<string | null>(null);

  // ... inside useEffect ...
  useEffect(() => {
    if (authContextError) {
      setAuthError(authContextError);
    }
  }, [authContextError]);
  const [currentProject, setCurrentProject] = useState<Project | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStatus, setGenerationStatus] = useState('');
  const [activeTab, setActiveTab] = useState<'preview' | 'code'>('preview');
  const [selectedLanguage, setSelectedLanguage] = useState(AFRICAN_LANGUAGES[0]); // English is now first
  const t = TRANSLATIONS[selectedLanguage.code] || TRANSLATIONS.en;
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showProjectList, setShowProjectList] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const [isRenaming, setIsRenaming] = useState(false);
  const [newName, setNewName] = useState('');
  const [globalError, setGlobalError] = useState<string | null>(null);

  useEffect(() => {
    if (authContextError) {
      setGlobalError(authContextError);
    }
  }, [authContextError]);

  useEffect(() => {
    if (!process.env.GEMINI_API_KEY) {
      setGlobalError("Gemini API Key is missing. Please set it in the environment variables to enable app generation.");
    }
  }, []);

  useEffect(() => {
    if (!user) {
      setProjects([]);
      return;
    }

    const q = query(
      collection(db, 'projects'),
      where('userId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const projs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Project));
      setProjects(projs);
      // Sync current project if it's in the list
      if (currentProject) {
        const updated = projs.find(p => p.id === currentProject.id);
        if (updated && updated.updatedAt !== currentProject.updatedAt) {
          setCurrentProject(updated);
        }
      }
    }, (error) => {
      console.error('Projects listener error:', error);
      setGlobalError(`Permission Error: Unable to load projects. ${error.message}`);
    });

    return unsubscribe;
  }, [user, currentProject?.id]);

  useEffect(() => {
    if (!currentProject) {
      setMessages([]);
      return;
    }

    const q = query(
      collection(db, 'projects', currentProject.id, 'messages')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Message));
      setMessages(msgs);
    }, (error) => {
      console.error('Messages listener error:', error);
      setGlobalError(`Permission Error: Unable to load messages. ${error.message}`);
    });

    return unsubscribe;
  }, [currentProject?.id]);

  const handleLogin = async () => {
    setAuthError(null);
    try {
      if (authMode === 'google') {
        await signIn();
      } else if (authMode === 'login') {
        await signInWithEmail(email, password);
      } else {
        await signUpWithEmail(email, password);
      }
    } catch (error: any) {
      console.error('Login failed:', error);
      setAuthError(error.message || 'Authentication failed');
    }
  };

  const handleLogout = () => logout();

  const createNewProject = async (userPrompt: string) => {
    const result = await generateProject(userPrompt, selectedLanguage.name, setGenerationStatus);
    
    const projectData = {
      userId: user!.uid,
      name: result.name,
      description: userPrompt,
      language: selectedLanguage.name,
      languageCode: selectedLanguage.code,
      code: result.code,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    try {
      const docRef = await addDoc(collection(db, 'projects'), projectData);
      const newProject = { id: docRef.id, ...projectData } as unknown as Project;
      setCurrentProject(newProject);

      await addDoc(collection(db, 'projects', docRef.id, 'messages'), {
        projectId: docRef.id,
        role: 'user',
        content: userPrompt,
        timestamp: serverTimestamp()
      });

      await addDoc(collection(db, 'projects', docRef.id, 'messages'), {
        projectId: docRef.id,
        role: 'assistant',
        content: result.explanation,
        timestamp: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'projects');
    }
  };

  const updateExistingProject = async (userPrompt: string) => {
    if (!currentProject) return;

    try {
      await addDoc(collection(db, 'projects', currentProject.id, 'messages'), {
        projectId: currentProject.id,
        role: 'user',
        content: userPrompt,
        timestamp: serverTimestamp()
      });

      const result = await editProject(userPrompt, currentProject.code, messages, currentProject.language, setGenerationStatus);
      
      await updateDoc(doc(db, 'projects', currentProject.id), {
        code: result.code,
        updatedAt: serverTimestamp()
      });

      await addDoc(collection(db, 'projects', currentProject.id, 'messages'), {
        projectId: currentProject.id,
        role: 'assistant',
        content: result.explanation,
        timestamp: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `projects/${currentProject.id}`);
    }
  };

  const handleSend = async () => {
    if (!input.trim() || !user) return;

    setIsGenerating(true);
    const userPrompt = input;
    setInput('');

    try {
      if (!currentProject) {
        await createNewProject(userPrompt);
      } else {
        await updateExistingProject(userPrompt);
      }
    } catch (error: any) {
      console.error('Operation failed:', error);
      let errorMessage = 'An unexpected error occurred. Please try again.';
      
      // Handle specific error codes
      if (error.message?.includes('429') || error.message?.includes('RESOURCE_EXHAUSTED')) {
        errorMessage = "You've reached the AI generation limit for now. Please wait a minute and try again.";
      } else {
        try {
          const parsedError = JSON.parse(error.message);
          errorMessage = parsedError.error || errorMessage;
        } catch {
          errorMessage = error.message || errorMessage;
        }
      }
      setGlobalError(errorMessage);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCodeChange = async (newCode: string) => {
    if (!currentProject) return;
    
    setCurrentProject(prev => prev ? { ...prev, code: newCode } : null);
    
    // Debounced update to Firestore could be added here
    try {
      await updateDoc(doc(db, 'projects', currentProject.id), {
        code: newCode,
        updatedAt: new Date().toISOString()
      });
    } catch (error) {
      console.error('Code update failed:', error);
    }
  };

  const handleDownload = () => {
    if (!currentProject) return;
    const blob = new Blob([currentProject.code], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${currentProject.name.replace(/\s+/g, '_')}.tsx`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleRename = async () => {
    if (!currentProject || !newName.trim()) return;
    try {
      await updateDoc(doc(db, 'projects', currentProject.id), {
        name: newName.trim(),
        updatedAt: new Date().toISOString()
      });
      setCurrentProject(prev => prev ? { ...prev, name: newName.trim() } : null);
      setIsRenaming(false);
    } catch (error) {
      console.error('Rename failed:', error);
    }
  };

  const deleteProject = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'projects', id));
      if (currentProject?.id === id) setCurrentProject(null);
      setDeleteId(null);
    } catch (error) {
      console.error('Delete failed:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#040a08] flex items-center justify-center relative overflow-hidden">
        <div className="fula-glow w-[400px] h-[400px] bg-fula-green/30 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
        <div className="fula-glow w-[300px] h-[300px] bg-fula-orange/10 top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2" style={{ animationDelay: '2s' }} />
        <div className="relative z-10">
          <Loader2 className="w-10 h-10 text-emerald-500 animate-spin" />
          <div className="absolute inset-0 bg-emerald-500/20 blur-xl rounded-full animate-pulse" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className={cn(
        "min-h-screen bg-transparent flex flex-col items-center justify-center p-6 md:p-12 relative overflow-hidden",
        selectedLanguage.code === 'ff-adlm' && "font-adlam"
      )}>
        {/* Premium Background Effects */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
          <div className="fula-glow w-[800px] h-[800px] bg-fula-green/40 -top-48 -left-48" />
          <div className="fula-glow w-[600px] h-[600px] bg-fula-indigo/20 bottom-0 -right-24" style={{ animationDelay: '2s' }} />
          <div className="fula-glow w-[500px] h-[500px] bg-fula-earth/15 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" style={{ animationDelay: '4s' }} />
        </div>

        {/* Signature Brand Rail Text */}
        <div className="fixed left-8 top-1/2 -translate-y-1/2 hidden xl:flex flex-col items-center gap-12 z-50 pointer-events-none">
          <div className="h-24 w-[1px] bg-gradient-to-b from-transparent via-fula-sand/30 to-transparent" />
          <span className="writing-vertical-rl rotate-180 text-[10px] font-bold tracking-[0.5em] uppercase text-fula-sand/20 select-none">
            GANDO • Fulani Heritage
          </span>
          <div className="h-24 w-[1px] bg-gradient-to-b from-transparent via-fula-sand/30 to-transparent" />
        </div>

        {/* Brand Mark Watermark */}
        <div className="fixed bottom-8 left-8 z-50 pointer-events-none opacity-10">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-fula-sand flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-fula-green" />
            </div>
            <span className="text-[11px] font-bold tracking-widest uppercase text-fula-sand">
              GANDO
            </span>
          </div>
        </div>

        {/* Language Selector Top Right */}
        <div className="absolute top-8 right-8 z-50">
          <LanguageSelector 
            currentLanguage={selectedLanguage}
            languages={AFRICAN_LANGUAGES}
            onSelect={setSelectedLanguage}
          />
        </div>

        <div className="fula-glow w-[500px] h-[500px] bg-fula-orange/5 top-[-10%] right-[-10%]" style={{ animationDelay: '1s' }} />
        <motion.div 
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-5xl w-full text-center space-y-16 relative z-10 py-12 md:py-20"
        >
          <div className="space-y-10">
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className={cn(
                "inline-flex items-center gap-2.5 px-5 py-2 rounded-full bg-white/[0.03] border border-white/10 text-zinc-400 text-[12px] font-bold tracking-[0.2em] uppercase",
                selectedLanguage.code === 'ff-adlm' && "font-adlam"
              )}
            >
              <Sparkles className="w-4 h-4 text-emerald-500" />
              {t.appName} {t.beta}
            </motion.div>
            
            <div className="space-y-8">
              <h1 className={cn(
                "text-6xl md:text-8xl lg:text-9xl font-bold tracking-tight leading-[0.95] text-white",
                selectedLanguage.code === 'ff-adlm' ? "font-adlam" : "font-display"
              )}>
                {selectedLanguage.code === 'ff-adlm' ? (
                  t.heroTitle.includes(' 𞤫 ') ? (
                    <>
                      {t.heroTitle.split(' 𞤫 ')[0]} <br />
                      <span className="gradient-text">𞤫 {t.heroTitle.split(' 𞤫 ')[1]}</span>
                    </>
                  ) : (
                    <span className="gradient-text">{t.heroTitle}</span>
                  )
                ) : t.heroTitle.includes('with') ? (
                  <>
                    {t.heroTitle.split('with')[0]} <br />
                    <span className="gradient-text">with {t.heroTitle.split('with')[1]}</span>
                  </>
                ) : (
                  <span className="gradient-text">{t.heroTitle}</span>
                )}
              </h1>
              <p className={cn(
                "text-zinc-500 text-xl md:text-2xl max-w-3xl mx-auto font-medium leading-relaxed",
                selectedLanguage.code === 'ff-adlm' && "font-adlam"
              )}>
                {t.heroSubtitle}
              </p>
            </div>
          </div>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="flex flex-col items-center gap-8 w-full max-w-md mx-auto"
          >
            {authMode === 'google' ? (
              <div className="w-full space-y-4">
                <button 
                  onClick={handleLogin}
                  className="btn-primary w-full py-4 text-lg flex items-center justify-center gap-4 group"
                >
                  <img src="https://www.google.com/favicon.ico" className="w-5 h-5" alt="Google" />
                  {t.loginWithGoogle}
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </button>
                {authError && <p className="text-red-400 text-xs font-medium text-center px-2">{authError}</p>}
              </div>
            ) : (
              <div className="w-full space-y-4 bg-white/[0.03] p-8 rounded-[2rem] border border-white/10">
                <h3 className="text-xl font-bold text-white mb-6">
                  {authMode === 'login' ? 'Welcome Back' : 'Create Account'}
                </h3>
                <div className="space-y-4">
                  <input 
                    type="email" 
                    placeholder="Email Address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-emerald-500/50 transition-all"
                  />
                  <input 
                    type="password" 
                    placeholder="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-emerald-500/50 transition-all"
                  />
                </div>
                {authError && <p className="text-red-400 text-xs font-medium px-2">{authError}</p>}
                <button 
                  onClick={handleLogin}
                  className="btn-primary w-full py-4 font-bold text-lg"
                >
                  {authMode === 'login' ? 'Sign In' : 'Sign Up'}
                </button>
              </div>
            )}

            <div className="flex flex-col items-center gap-4">
              <button 
                onClick={() => {
                  setAuthMode(authMode === 'google' ? 'login' : 'google');
                  setAuthError(null);
                }}
                className="text-zinc-500 hover:text-white text-sm font-medium transition-colors"
              >
                {authMode === 'google' ? 'Or use email & password' : 'Back to Google Login'}
              </button>
              
              {authMode !== 'google' && (
                <button 
                  onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}
                  className="text-emerald-500 hover:text-emerald-400 text-sm font-bold transition-colors"
                >
                  {authMode === 'login' ? "Don't have an account? Sign Up" : "Already have an account? Sign In"}
                </button>
              )}
            </div>

            <div className="flex flex-wrap justify-center gap-x-6 gap-y-3 max-w-xl">
              {AFRICAN_LANGUAGES.map((lang) => (
                <span key={lang.code} className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-600 hover:text-zinc-400 transition-colors cursor-default">
                  {lang.name}
                </span>
              ))}
            </div>
          </motion.div>
        </motion.div>
      </div>
    );
  }

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className={cn(
        "h-screen w-screen bg-transparent flex overflow-hidden font-sans selection:bg-emerald-500/30 selection:text-emerald-200 relative",
        selectedLanguage.code === 'ff-adlm' && "font-adlam"
      )}
    >
      {/* Premium Background Effects */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        <div className="fula-glow w-[800px] h-[800px] bg-fula-green/40 -top-48 -left-48" />
        <div className="fula-glow w-[600px] h-[600px] bg-fula-indigo/20 bottom-0 -right-24" style={{ animationDelay: '2s' }} />
        <div className="fula-glow w-[500px] h-[500px] bg-fula-earth/15 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" style={{ animationDelay: '4s' }} />
        
        {/* Signature Brand Rail Text (Main App) */}
        <div className="fixed right-8 top-1/2 -translate-y-1/2 hidden xl:flex flex-col items-center gap-12 z-10 opacity-20">
          <div className="h-24 w-[1px] bg-gradient-to-b from-transparent via-fula-sand/30 to-transparent" />
          <span className="writing-vertical-rl text-[10px] font-bold tracking-[0.5em] uppercase text-fula-sand select-none">
            GANDO • Fulani Heritage
          </span>
          <div className="h-24 w-[1px] bg-gradient-to-b from-transparent via-fula-sand/30 to-transparent" />
        </div>
      </div>
      {/* Sidebar */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.aside 
            initial={{ x: -300, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -300, opacity: 0 }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            className="w-80 bg-[#040a08]/60 backdrop-blur-3xl border-r border-white/5 flex flex-col z-50 shadow-2xl"
          >
            <div className="p-8 flex items-center justify-between">
              <div className="flex items-center gap-4 group cursor-pointer" onClick={() => { setCurrentProject(null); setMessages([]); }}>
                <div className="w-12 h-12 bg-fula-sand rounded-2xl flex items-center justify-center shadow-2xl shadow-fula-sand/10 group-hover:rotate-6 transition-transform duration-500">
                  <Sparkles className="w-7 h-7 text-fula-green" />
                </div>
                <span className={cn(
                  "font-bold text-2xl tracking-tight text-white",
                  selectedLanguage.code === 'ff-adlm' ? "font-adlam" : "font-display"
                )}>
                  {t.appName}
                </span>
              </div>
              <button 
                onClick={() => setSidebarOpen(false)}
                className="p-2.5 hover:bg-white/5 rounded-2xl transition-all text-zinc-500 hover:text-white group"
              >
                <ChevronLeft className="w-6 h-6 group-hover:-translate-x-0.5 transition-transform" />
              </button>
            </div>

            <div className="px-6 pb-8">
              <button 
                onClick={() => {
                  setCurrentProject(null);
                  setMessages([]);
                }}
                className="w-full flex items-center gap-4 px-6 py-4 bg-[#C2B280] text-[#040a08] rounded-2xl font-bold hover:bg-[#D2C290] transition-all shadow-2xl shadow-[#C2B280]/10 active:scale-[0.98] group"
              >
                <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform" />
                {t.newProject}
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 space-y-1 custom-scrollbar">
              <div className="px-6 py-3 text-[10px] font-bold text-zinc-600 uppercase tracking-[0.2em] flex items-center justify-between">
                {t.recentProjects}
                <span className="bg-zinc-900 px-2 py-0.5 rounded-full text-[9px] border border-white/5">{projects.length}</span>
              </div>
              {projects.length === 0 && (
                <div className="px-6 py-8 text-center space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-white/[0.02] border border-white/5 flex items-center justify-center mx-auto opacity-20">
                    <History className="w-6 h-6 text-zinc-500" />
                  </div>
                  <p className="text-[11px] text-zinc-600 font-medium">No projects yet.<br/>Start a conversation to build one.</p>
                </div>
              )}
              {projects.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setCurrentProject(p)}
                  className={cn(
                    "w-full flex items-center gap-4 px-6 py-4 rounded-2xl text-sm transition-all group relative border",
                    currentProject?.id === p.id 
                      ? "bg-white/[0.05] text-white border-white/10 shadow-xl" 
                      : "text-zinc-500 hover:bg-white/[0.03] hover:text-zinc-300 border-transparent"
                  )}
                >
                  <div className={cn(
                    "w-2 h-2 rounded-full transition-all duration-500",
                    currentProject?.id === p.id ? "bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.5)] scale-125" : "bg-zinc-800"
                  )} />
                  <span className="flex-1 text-left truncate font-bold">{p.name}</span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={(e) => { 
                        e.stopPropagation(); 
                        const blob = new Blob([p.code], { type: 'text/plain' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `${p.name.replace(/\s+/g, '_')}.tsx`;
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                        URL.revokeObjectURL(url);
                      }}
                      className="p-1.5 opacity-40 group-hover:opacity-100 hover:bg-white/10 hover:text-white rounded-xl transition-all"
                      title={t.download}
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button
                      onClick={(e) => { 
                        e.stopPropagation(); 
                        setDeleteId(p.id);
                      }}
                      className="p-1.5 opacity-40 group-hover:opacity-100 hover:bg-red-500/10 hover:text-red-400 rounded-xl transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </button>
              ))}
            </div>

            {/* Delete Confirmation Overlay */}
            <AnimatePresence>
              {deleteId && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm"
                >
                  <motion.div 
                    initial={{ scale: 0.9, opacity: 0, y: 20 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ scale: 0.9, opacity: 0, y: 20 }}
                    className="max-w-sm w-full bg-[#040a08] border border-white/10 p-8 rounded-[2.5rem] shadow-2xl relative overflow-hidden"
                  >
                    <div className="fula-glow w-[200px] h-[200px] bg-red-500/10 -top-24 -left-24" />
                    
                    <div className="relative z-10 text-center space-y-6">
                      <div className="w-16 h-16 bg-red-500/10 rounded-2xl flex items-center justify-center mx-auto mb-2">
                        <AlertTriangle className="w-8 h-8 text-red-400" />
                      </div>
                      
                      <div className="space-y-2">
                        <h3 className="text-xl font-bold text-white">{t.deleteConfirm}</h3>
                        <p className="text-sm text-zinc-500 leading-relaxed font-medium">
                          This action cannot be undone. All project data will be permanently removed.
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-3 pt-2">
                        <button 
                          onClick={() => setDeleteId(null)}
                          className="px-6 py-3 rounded-2xl bg-white/5 hover:bg-white/10 text-zinc-400 font-bold transition-all"
                        >
                          Cancel
                        </button>
                        <button 
                          onClick={() => deleteProject(deleteId)}
                          className="px-6 py-3 rounded-2xl bg-red-500 hover:bg-red-400 text-white font-bold transition-all shadow-xl shadow-red-500/20"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="p-6 border-t border-white/5 bg-black/40 backdrop-blur-md">
              <div className="flex items-center gap-4 p-4 rounded-[2rem] bg-white/[0.02] border border-white/5 hover:border-white/10 transition-all group cursor-default">
                <div className="relative">
                  <img src={user.photoURL || ''} className="w-12 h-12 rounded-2xl border border-white/10 group-hover:scale-105 transition-transform shadow-xl" alt={user.displayName || ''} />
                  <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 border-[3px] border-[#040a08] rounded-full" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-white truncate">{user.displayName}</p>
                  <p className="text-[11px] text-zinc-500 truncate font-medium">{user.email}</p>
                </div>
                <button 
                  onClick={handleLogout}
                  className="p-2.5 hover:bg-red-500/10 rounded-2xl text-zinc-500 hover:text-red-400 transition-all"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1 flex flex-col relative min-w-0 bg-transparent pt-16">
        {/* Decorative Background Elements */}
        <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
          <div className="fula-glow w-[600px] h-[600px] bg-fula-green/30 -top-48 -left-48" />
          <div className="fula-glow w-[500px] h-[500px] bg-fula-indigo/20 bottom-0 -right-24" style={{ animationDelay: '2s' }} />
          <div className="fula-glow w-[400px] h-[400px] bg-fula-earth/15 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" style={{ animationDelay: '4s' }} />
        </div>

        {/* Header */}
        <header className="h-16 bg-[#040a08]/40 backdrop-blur-2xl border-b border-white/5 flex items-center justify-between px-8 z-40 fixed top-0 left-0 right-0">
          <LanguageSelector 
            currentLanguage={selectedLanguage}
            languages={AFRICAN_LANGUAGES}
            onSelect={setSelectedLanguage}
            className="absolute right-8 top-1/2 -translate-y-1/2 hidden sm:block"
          />
          {globalError && (
            <div className="absolute top-20 left-1/2 -translate-x-1/2 w-full max-w-md z-50">
              <motion.div 
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-red-500/10 border border-red-500/20 p-4 rounded-2xl backdrop-blur-xl flex items-center gap-4 shadow-2xl"
              >
                <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0" />
                <p className="text-xs text-red-400 flex-1">{globalError}</p>
                <button 
                  onClick={() => setGlobalError(null)}
                  className="p-1 hover:bg-white/5 rounded-lg transition-all"
                >
                  <Plus className="w-4 h-4 text-zinc-500 rotate-45" />
                </button>
              </motion.div>
            </div>
          )}
          <div className="flex items-center gap-8">
            {!sidebarOpen && (
              <div className="flex items-center gap-6">
                <button 
                  onClick={() => setSidebarOpen(true)}
                  className="p-2.5 hover:bg-white/5 rounded-2xl transition-all text-zinc-500 hover:text-white group"
                >
                  <ChevronRight className="w-6 h-6 group-hover:translate-x-0.5 transition-transform" />
                </button>
                <div className="flex items-center gap-3 group cursor-pointer" onClick={() => { setCurrentProject(null); setMessages([]); }}>
                  <div className="w-10 h-10 bg-emerald-500 rounded-2xl flex items-center justify-center shadow-2xl shadow-emerald-500/20 group-hover:rotate-6 transition-transform">
                    <Sparkles className="w-6 h-6 text-white" />
                  </div>
                  <span className={cn(
                    "font-bold text-xl tracking-tight text-white hidden sm:block",
                    selectedLanguage.code === 'ff-adlm' ? "font-adlam" : "font-display"
                  )}>
                    {t.appName}
                  </span>
                </div>
              </div>
            )}
            
            <div className="flex items-center gap-4">
              {currentProject ? (
                <div className="flex items-center gap-4">
                  <div className="flex flex-col">
                    {isRenaming ? (
                      <input 
                        autoFocus
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        onBlur={handleRename}
                        onKeyDown={(e) => e.key === 'Enter' && handleRename()}
                        className="bg-zinc-900 border border-emerald-500/30 rounded-xl px-3 py-1 text-sm focus:outline-none text-white w-48 font-bold"
                      />
                    ) : (
                      <h2 
                        className="text-sm font-bold text-white cursor-pointer hover:text-emerald-400 transition-colors flex items-center gap-3 group"
                        onClick={() => {
                          setIsRenaming(true);
                          setNewName(currentProject.name);
                        }}
                      >
                        {currentProject.name}
                        <ChevronRight className="w-4 h-4 text-zinc-700 group-hover:text-emerald-500 transition-colors" />
                      </h2>
                    )}
                  </div>
                  <div className="px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-500 text-[10px] font-bold uppercase tracking-[0.2em] border border-emerald-500/20">
                    {currentProject.language}
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 overflow-x-auto pb-1 no-scrollbar max-w-[40vw]">
                  {AFRICAN_LANGUAGES.map((lang) => (
                    <button
                      key={lang.code}
                      onClick={() => setSelectedLanguage(lang)}
                      className={cn(
                        "px-4 py-2 rounded-full text-[11px] font-bold transition-all whitespace-nowrap border",
                        selectedLanguage.code === lang.code 
                          ? "bg-white text-black border-white shadow-2xl shadow-white/10" 
                          : "bg-white/[0.03] text-zinc-500 hover:bg-white/[0.08] hover:text-zinc-300 border-white/5"
                      )}
                    >
                      {lang.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {currentProject && (
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5 p-1.5 bg-white/[0.03] rounded-2xl border border-white/5">
                <button
                  onClick={() => setActiveTab('preview')}
                  className={cn(
                    "flex items-center gap-2.5 px-5 py-2 rounded-xl text-xs font-bold transition-all",
                    activeTab === 'preview' ? "bg-white text-black shadow-2xl" : "text-zinc-500 hover:text-zinc-300"
                  )}
                >
                  <Eye className="w-4 h-4" />
                  {t.preview}
                </button>
                <button
                  onClick={() => setActiveTab('code')}
                  className={cn(
                    "flex items-center gap-2.5 px-5 py-2 rounded-xl text-xs font-bold transition-all",
                    activeTab === 'code' ? "bg-white text-black shadow-2xl" : "text-zinc-500 hover:text-zinc-300"
                  )}
                >
                  <CodeIcon className="w-4 h-4" />
                  {t.code}
                </button>
              </div>

              <div className="w-px h-6 bg-white/10 mx-1" />

              <div className="flex items-center gap-3">
                <button 
                  onClick={handleDownload}
                  className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-fula-sand text-fula-green font-bold transition-all shadow-xl shadow-fula-sand/10 hover:shadow-fula-sand/20 active:scale-95 group"
                  title={t.download}
                >
                  <Download className="w-4.5 h-4.5 group-hover:scale-110 transition-transform" />
                  <span className="text-xs">{t.download}</span>
                </button>

                <button 
                  onClick={() => {
                    const sharedUrl = "https://ais-pre-57brsfzipvwqentuwwtsuq-129927387986.us-east5.run.app";
                    navigator.clipboard.writeText(sharedUrl);
                    setGenerationStatus("Link copied to clipboard!");
                    setTimeout(() => setGenerationStatus(""), 3000);
                  }}
                  className="flex items-center gap-2 px-3 md:px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 transition-all text-zinc-400 hover:text-white group"
                  title={t.share}
                >
                  <Share2 className="w-4 h-4 group-hover:scale-110 transition-transform" />
                  <span className="text-xs font-medium hidden sm:inline">{t.share}</span>
                </button>
                
                <button 
                  onClick={() => {
                    const sharedUrl = "https://ais-pre-57brsfzipvwqentuwwtsuq-129927387986.us-east5.run.app";
                    window.open(sharedUrl, '_blank');
                  }}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#C2B280] hover:bg-[#D2C290] text-[#040a08] font-bold transition-all shadow-[0_0_20px_rgba(194,178,128,0.2)] hover:shadow-[0_0_30px_rgba(194,178,128,0.4)] active:scale-95 group"
                >
                  <Rocket className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  <span className="text-xs">{t.deploy}</span>
                </button>
              </div>
            </div>
          )}
        </header>

        {/* Workspace */}
        <div className="flex-1 flex overflow-hidden">
          {/* Chat Panel */}
          <div className={cn(
            "flex flex-col transition-all duration-700 border-r border-white/5 bg-[#040a08]/40 backdrop-blur-3xl relative z-10",
            currentProject ? "w-[450px]" : "w-full"
          )}>
            <Chat 
              messages={messages}
              input={input}
              setInput={setInput}
              onSend={handleSend}
              isGenerating={isGenerating}
              generationStatus={generationStatus}
              selectedLanguage={selectedLanguage.name}
              languageCode={selectedLanguage.code}
              t={t}
            />
          </div>

          {/* Preview/Code Panel */}
          <AnimatePresence mode="wait">
            {currentProject && (
              <motion.div 
                initial={{ opacity: 0, x: 40 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 40 }}
                transition={{ type: "spring", damping: 30, stiffness: 200 }}
                className="flex-1 bg-[#030303] relative overflow-hidden"
              >
                {activeTab === 'preview' ? (
                  <Preview code={currentProject.code} />
                ) : (
                  <CodeEditor 
                    code={currentProject.code} 
                    onChange={handleCodeChange} 
                    t={t}
                    languageCode={selectedLanguage.code}
                  />
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </motion.div>
  );
}
