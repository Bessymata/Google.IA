import { useState, useEffect, useMemo, ReactNode } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  CheckCircle2, 
  Circle, 
  Clock, 
  Sparkles, 
  LayoutDashboard, 
  Timer, 
  Settings,
  BrainCircuit,
  ChevronRight,
  Flame,
  LogOut,
  LogIn,
  User as UserIcon,
  Menu,
  X
} from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { Task, AIInsight } from './types';
import { 
  auth, 
  db, 
  googleProvider, 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged, 
  User,
  collection,
  query,
  where,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  setDoc,
  getDoc,
  handleFirestoreError,
  OperationType
} from './firebase';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'timer' | 'settings'>('dashboard');
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [timeLeft, setTimeLeft] = useState(10 * 60);
  const [aiInsights, setAiInsights] = useState<AIInsight[]>([]);
  const [isLoadingAI, setIsLoadingAI] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        // Ensure user document exists
        const userRef = doc(db, 'users', user.uid);
        const userSnap = await getDoc(userRef);
        if (!userSnap.exists()) {
          await setDoc(userRef, {
            uid: user.uid,
            email: user.email,
            displayName: user.displayName,
            photoURL: user.photoURL,
            role: 'user'
          });
        }
        setUser(user);
      } else {
        setUser(null);
      }
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // Firestore Tasks Listener
  useEffect(() => {
    if (!user) {
      setTasks([]);
      return;
    }

    const q = query(collection(db, 'tasks'), where('authorUid', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const taskList: Task[] = [];
      snapshot.forEach((doc) => {
        taskList.push({ ...doc.data() as Task, id: doc.id });
      });
      setTasks(taskList.sort((a, b) => b.createdAt - a.createdAt));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'tasks');
    });

    return () => unsubscribe();
  }, [user]);

  // Timer logic
  useEffect(() => {
    let interval: any;
    if (isTimerRunning && timeLeft > 0) {
      interval = setInterval(() => setTimeLeft(prev => prev - 1), 1000);
    } else if (timeLeft === 0) {
      setIsTimerRunning(false);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, timeLeft]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const addTask = async (title: string) => {
    if (!user) return;
    const newTask = {
      title,
      priority: 'medium',
      status: 'todo',
      createdAt: Date.now(),
      authorUid: user.uid,
    };
    try {
      const docRef = await addDoc(collection(db, 'tasks'), newTask);
      await updateDoc(docRef, { id: docRef.id });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'tasks');
    }
  };

  const toggleTask = async (task: Task) => {
    try {
      const taskRef = doc(db, 'tasks', task.id);
      await updateDoc(taskRef, { status: task.status === 'done' ? 'todo' : 'done' });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `tasks/${task.id}`);
    }
  };

  const deleteTask = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'tasks', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `tasks/${id}`);
    }
  };

  const getAIAdvice = async () => {
    if (tasks.length === 0) return;
    setIsLoadingAI(true);
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3.1-flash-lite-preview",
        contents: `Analiza estas tareas y da 3 consejos de productividad cortos y de alto impacto para una sesión de "Trabajo Profundo" (Deep Work): ${tasks.map(t => t.title).join(', ')}. Devuelve un array JSON de objetos {type: 'tip'|'warning'|'encouragement', content: string} en español.`,
        config: { responseMimeType: "application/json" }
      });
      const insights = JSON.parse(response.text || '[]');
      setAiInsights(insights);
    } catch (error) {
      console.error("AI Error:", error);
    } finally {
      setIsLoadingAI(false);
    }
  };

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Login Error:", error);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout Error:", error);
    }
  };

  if (!isAuthReady) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
          className="w-12 h-12 border-4 border-accent border-t-transparent rounded-full"
        />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-8 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_50%,rgba(242,125,38,0.1),transparent_70%)]" />
        
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative z-10 text-center max-w-md"
        >
          <div className="w-20 h-20 bg-accent rounded-3xl flex items-center justify-center shadow-[0_0_40px_rgba(242,125,38,0.4)] mx-auto mb-8">
            <Flame className="text-black w-10 h-10" />
          </div>
          <h1 className="text-5xl font-display mb-4">FocusFlow AI</h1>
          <p className="text-white/60 mb-12 leading-relaxed">
            Potencia tu productividad al máximo. Conecta tu cuenta para sincronizar tu progreso en todos tus dispositivos.
          </p>
          
          <button 
            onClick={handleLogin}
            className="w-full btn-primary flex items-center justify-center gap-3 py-4 text-lg"
          >
            <LogIn className="w-5 h-5" />
            Iniciar sesión con Google
          </button>
          
          <p className="mt-8 text-xs text-white/20 uppercase tracking-widest font-bold">
            Seguro • Privado • Potenciado por IA
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground selection:bg-accent selection:text-black">
      {/* Navigation Sidebar */}
      <nav className="fixed left-0 top-0 h-full w-20 hidden md:flex flex-col items-center py-8 border-r border-border glass z-50">
        <div className="mb-12">
          <div className="w-10 h-10 bg-accent rounded-xl flex items-center justify-center shadow-[0_0_20px_rgba(242,125,38,0.3)]">
            <Flame className="text-black w-6 h-6" />
          </div>
        </div>
        
        <div className="flex-1 flex flex-col gap-8">
          <NavButton active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} icon={<LayoutDashboard />} label="Panel" />
          <NavButton active={activeTab === 'timer'} onClick={() => setActiveTab('timer')} icon={<Timer />} label="Reloj" />
          <NavButton active={activeTab === 'settings'} onClick={() => setActiveTab('settings')} icon={<Settings />} label="Ajustes" />
        </div>

        <div className="flex flex-col gap-6 items-center">
          <div className="w-10 h-10 rounded-full overflow-hidden border border-white/10">
            <img src={user.photoURL || ''} alt={user.displayName || ''} className="w-full h-full object-cover" />
          </div>
          <button 
            onClick={handleLogout}
            className="p-3 text-white/40 hover:text-red-400 transition-colors"
          >
            <LogOut className="w-6 h-6" />
          </button>
        </div>
      </nav>

      {/* Mobile Header */}
      <div className="md:hidden flex items-center justify-between p-4 glass border-b border-border sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-accent rounded-lg flex items-center justify-center">
            <Flame className="text-black w-5 h-5" />
          </div>
          <span className="font-display text-xl">FocusFlow</span>
        </div>
        <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
          {isMobileMenuOpen ? <X /> : <Menu />}
        </button>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="md:hidden fixed inset-0 bg-background z-40 pt-20 px-6"
          >
            <div className="flex flex-col gap-4">
              <MobileNavButton active={activeTab === 'dashboard'} onClick={() => { setActiveTab('dashboard'); setIsMobileMenuOpen(false); }} icon={<LayoutDashboard />} label="Panel" />
              <MobileNavButton active={activeTab === 'timer'} onClick={() => { setActiveTab('timer'); setIsMobileMenuOpen(false); }} icon={<Timer />} label="Reloj" />
              <MobileNavButton active={activeTab === 'settings'} onClick={() => { setActiveTab('settings'); setIsMobileMenuOpen(false); }} icon={<Settings />} label="Ajustes" />
              <hr className="border-white/10 my-4" />
              <button 
                onClick={handleLogout}
                className="flex items-center gap-4 p-4 text-red-400 font-medium"
              >
                <LogOut className="w-5 h-5" />
                Cerrar sesión
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="md:pl-20 min-h-screen">
        <div className="max-w-5xl mx-auto px-6 md:px-8 py-8 md:py-12">
          
          <header className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <motion.p 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-accent text-sm font-semibold tracking-widest uppercase mb-2"
              >
                {new Date().toLocaleDateString('es-ES', { weekday: 'long', month: 'long', day: 'numeric' })}
              </motion.p>
              <motion.h1 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="text-4xl md:text-6xl font-display"
              >
                Bienvenido, <span className="text-white/30 italic">{user.displayName?.split(' ')[0] || user.email?.split('@')[0]}</span>
              </motion.h1>
            </div>
            
            <button 
              onClick={getAIAdvice}
              disabled={isLoadingAI}
              className="flex items-center justify-center gap-2 px-6 py-3 rounded-full glass hover:bg-white/10 transition-colors disabled:opacity-50 w-full md:w-auto"
            >
              <Sparkles className={`w-4 h-4 text-accent ${isLoadingAI ? 'animate-pulse' : ''}`} />
              <span className="text-sm font-medium">Estratega IA</span>
            </button>
          </header>

          {activeTab === 'dashboard' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Left Column: Tasks */}
              <div className="lg:col-span-2 space-y-6">
                <section className="card-premium">
                  <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-display">Enfoque Actual</h2>
                    <span className="text-xs text-white/40 font-mono uppercase tracking-tighter">
                      {tasks.filter(t => t.status !== 'done').length} Pendientes
                    </span>
                  </div>

                  <div className="space-y-3">
                    <div className="relative">
                      <input 
                        type="text" 
                        placeholder="¿Cuál es el siguiente gran paso?"
                        className="w-full bg-white/5 border border-white/10 rounded-xl py-4 pl-12 pr-4 focus:outline-none focus:border-accent/50 transition-colors"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && e.currentTarget.value) {
                            addTask(e.currentTarget.value);
                            e.currentTarget.value = '';
                          }
                        }}
                      />
                      <Plus className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30 w-5 h-5" />
                    </div>

                    <AnimatePresence mode="popLayout">
                      {tasks.map((task) => (
                        <motion.div 
                          key={task.id}
                          layout
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.95 }}
                          className={`group flex items-center gap-4 p-4 rounded-xl border transition-all duration-300 ${
                            task.status === 'done' ? 'bg-white/2 border-transparent opacity-50' : 'bg-white/5 border-white/5 hover:border-white/20'
                          }`}
                        >
                          <button onClick={() => toggleTask(task)}>
                            {task.status === 'done' ? (
                              <CheckCircle2 className="w-6 h-6 text-accent" />
                            ) : (
                              <Circle className="w-6 h-6 text-white/20 group-hover:text-white/40 transition-colors" />
                            )}
                          </button>
                          <span className={`flex-1 font-medium ${task.status === 'done' ? 'line-through' : ''}`}>
                            {task.title}
                          </span>
                          <div className="flex items-center gap-2 md:opacity-0 group-hover:opacity-100 transition-opacity">
                            <button 
                              onClick={() => deleteTask(task.id)}
                              className="p-2 hover:bg-red-500/10 rounded-lg text-white/20 hover:text-red-400"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                </section>
              </div>

              {/* Right Column: AI & Timer Mini */}
              <div className="space-y-8">
                {/* Timer Widget Mini */}
                <section className="card-premium bg-accent/5 border-accent/20 relative overflow-hidden">
                  <div className="absolute -right-12 -top-12 w-32 h-32 bg-accent/10 rounded-full blur-3xl" />
                  
                  <div className="relative z-10">
                    <div className="flex items-center gap-2 mb-4 text-accent">
                      <Clock className="w-4 h-4" />
                      <span className="text-xs font-bold uppercase tracking-widest">Sesión de Enfoque</span>
                    </div>
                    
                    <div className="text-6xl font-mono font-light mb-6 tracking-tighter">
                      {formatTime(timeLeft)}
                    </div>

                    <button 
                      onClick={() => setIsTimerRunning(!isTimerRunning)}
                      className="w-full btn-primary flex items-center justify-center gap-2"
                    >
                      {isTimerRunning ? 'Pausar' : 'Iniciar Enfoque'}
                    </button>
                  </div>
                </section>

                {/* AI Insights */}
                <section className="space-y-4">
                  <h3 className="text-sm font-bold uppercase tracking-widest text-white/40 px-2">Perspectivas IA</h3>
                  <AnimatePresence>
                    {aiInsights.length > 0 ? (
                      aiInsights.map((insight, i) => (
                        <motion.div 
                          key={i}
                          initial={{ opacity: 0, x: 20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: i * 0.1 }}
                          className="p-4 rounded-2xl glass border-l-4 border-l-accent"
                        >
                          <p className="text-sm text-white/80 leading-relaxed italic">
                            "{insight.content}"
                          </p>
                        </motion.div>
                      ))
                    ) : (
                      <div className="p-8 rounded-2xl border border-dashed border-white/10 flex flex-col items-center justify-center text-center">
                        <BrainCircuit className="w-8 h-8 text-white/10 mb-2" />
                        <p className="text-xs text-white/30">Genera perspectivas IA para optimizar tu flujo.</p>
                      </div>
                    )}
                  </AnimatePresence>
                </section>
              </div>
            </div>
          )}

          {activeTab === 'timer' && (
            <div className="flex flex-col items-center justify-center py-20">
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="card-premium p-16 text-center relative overflow-hidden max-w-2xl w-full"
              >
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(242,125,38,0.1),transparent_70%)]" />
                
                <div className="relative z-10">
                  <h2 className="text-sm font-bold uppercase tracking-[0.3em] text-accent mb-8">Sesión de Trabajo Profundo</h2>
                  
                  <div className="text-[12rem] font-mono font-light leading-none tracking-tighter mb-12">
                    {formatTime(timeLeft)}
                  </div>

                  <div className="flex gap-4 mb-12 justify-center">
                    {[10, 25, 50].map((mins) => (
                      <button
                        key={mins}
                        onClick={() => {
                          setIsTimerRunning(false);
                          setTimeLeft(mins * 60);
                        }}
                        className={`px-8 py-3 rounded-2xl text-sm font-bold uppercase tracking-widest transition-all ${
                          timeLeft === mins * 60 
                            ? 'bg-accent text-black shadow-[0_0_30px_rgba(242,125,38,0.4)]' 
                            : 'bg-white/5 text-white/40 hover:bg-white/10'
                        }`}
                      >
                        {mins}m
                      </button>
                    ))}
                  </div>

                  <div className="flex gap-4 max-w-md mx-auto">
                    <button 
                      onClick={() => setIsTimerRunning(!isTimerRunning)}
                      className="flex-1 btn-primary py-6 text-xl flex items-center justify-center gap-3"
                    >
                      {isTimerRunning ? <X className="w-6 h-6" /> : <Plus className="w-6 h-6" />}
                      {isTimerRunning ? 'Detener Sesión' : 'Iniciar Sesión'}
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="max-w-2xl mx-auto space-y-8">
              <section className="card-premium">
                <h2 className="text-2xl font-display mb-8">Ajustes de Cuenta</h2>
                
                <div className="flex items-center gap-6 p-6 rounded-2xl bg-white/5 border border-white/10 mb-8">
                  <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-accent/30">
                    <img src={user.photoURL || ''} alt={user.displayName || ''} className="w-full h-full object-cover" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold">{user.displayName}</h3>
                    <p className="text-white/40">{user.email}</p>
                    <div className="mt-2 inline-block px-3 py-1 rounded-full bg-accent/10 text-accent text-[10px] font-bold uppercase tracking-widest">
                      Miembro Premium
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 rounded-xl hover:bg-white/5 transition-colors cursor-pointer group">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center group-hover:text-accent transition-colors">
                        <Settings className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="font-medium">Preferencias de Perfil</p>
                        <p className="text-xs text-white/40">Gestiona tu nombre y avatar</p>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-white/20" />
                  </div>

                  <div className="flex items-center justify-between p-4 rounded-xl hover:bg-white/5 transition-colors cursor-pointer group">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center group-hover:text-accent transition-colors">
                        <Clock className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="font-medium">Ajustes del Temporizador</p>
                        <p className="text-xs text-white/40">Configura tus tiempos de enfoque y descanso</p>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-white/20" />
                  </div>
                </div>

                <hr className="border-white/10 my-8" />

                <button 
                  onClick={handleLogout}
                  className="w-full py-4 rounded-xl border border-red-500/20 text-red-400 font-bold uppercase tracking-widest hover:bg-red-500/10 transition-all flex items-center justify-center gap-3"
                >
                  <LogOut className="w-5 h-5" />
                  Cerrar sesión en FocusFlow
                </button>
              </section>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function NavButton({ active, icon, onClick, label }: { active: boolean, icon: ReactNode, onClick: () => void, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={`p-3 rounded-xl transition-all duration-300 relative group ${
        active ? 'text-accent bg-accent/10' : 'text-white/40 hover:text-white/80'
      }`}
    >
      {icon}
      {active && (
        <motion.div 
          layoutId="nav-active"
          className="absolute -right-2 top-1/2 -translate-y-1/2 w-1 h-6 bg-accent rounded-full"
        />
      )}
      <div className="absolute left-full ml-4 px-2 py-1 bg-white text-black text-[10px] font-bold rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap uppercase tracking-widest z-[60]">
        {label}
      </div>
    </button>
  );
}

function MobileNavButton({ active, icon, onClick, label }: { active: boolean, icon: ReactNode, onClick: () => void, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={`flex items-center gap-4 p-4 rounded-xl transition-all ${
        active ? 'bg-accent/10 text-accent' : 'text-white/60'
      }`}
    >
      {icon}
      <span className="font-medium">{label}</span>
    </button>
  );
}
