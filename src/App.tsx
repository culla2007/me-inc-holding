import React, { useState, useRef, useEffect } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Brush } from 'recharts';
import { Activity, DollarSign, BookOpen, Instagram, ShoppingBag, Dumbbell, Brain, AlertCircle, Calendar, RotateCcw, BookMarked, Save, Bot, Send, X, Edit2, Wallet, GraduationCap, LogOut, LogIn, UserPlus, RefreshCw, Eraser, TrendingUp, Clock, Monitor, HeartPulse, Coins, BarChart3, Maximize2, Trash2, Settings, Home, User as UserIcon, ShieldAlert, Cpu, Lock, Key, Mail, HelpCircle, ChevronRight, ArrowLeft } from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, onAuthStateChanged, updatePassword, sendPasswordResetEmail } from 'firebase/auth';
import type { User } from 'firebase/auth';
import { getFirestore, collection, addDoc, onSnapshot, query, deleteDoc, getDocs, doc, setDoc, getDoc } from 'firebase/firestore';

// --- TUS CLAVES (NO TOCADAS) ---
const firebaseConfig = {
  apiKey: "AIzaSyBrg-XM5YN12wBxh-z4_ixWLtbnYLPP7jw",
  authDomain: "me-inc-a828c.firebaseapp.com",
  projectId: "me-inc-a828c",
  storageBucket: "me-inc-a828c.firebasestorage.app",
  messagingSenderId: "301345516712",
  appId: "1:301345516712:web:6d2fc819e1dac27724269d",
  measurementId: "G-MV9J5VFMZK"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
// SEGUIMOS EN PRODUCCIÓN
const appId = 'me-inc-production-v1';

const TARGETS = { deepWork: 1.0, posts: 1, sales: 4 };

// PESOS POR DEFECTO
const DEFAULT_WEIGHTS = {
  studyHour: 1.5, readingPage: 0.1, examImpact: 5.0,
  postUpload: 2.0, igReach: 0.05, igEngage: 0.10, igFollowers: 0.15,
  retailUnitVolatility: 0.25, financeImpact: 10.0,
  gymSession: 1.0, sleepPenalty: -3.0, dopaminePerMinute: -0.10
};

const INITIAL_INPUTS = {
    studyHours: 0, posts: 0, sales: 4, readingPages: 0,
    gym: false, goodSleep: true, dopamineMinutes: 0,
    examGrade: '', examWeight: 20, 
    igReachVar: '', igEngageVar: '', igFollowersVar: '', 
    monthlyIncome: '', monthlyExpenses: ''
};

// HELPERS
const formatDate = (isoString: string) => {
    if (!isoString) return '';
    return new Date(isoString).toLocaleString('es-ES', { 
        day: '2-digit', month: '2-digit', year: 'numeric', 
        hour: '2-digit', minute: '2-digit' 
    });
};

const App = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [loadingData, setLoadingData] = useState(false);
  const [view, setView] = useState<'dashboard' | 'settings'>('dashboard');

  const [companyName, setCompanyName] = useState("ME INC.");
  const [isEditingName, setIsEditingName] = useState(false);
  const [timeRange, setTimeRange] = useState('1D');
  
  // ESTADO DE PESOS
  const [weights, setWeights] = useState(DEFAULT_WEIGHTS);
  const [isSavingWeights, setIsSavingWeights] = useState(false);
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  
  const [expandedChart, setExpandedChart] = useState<{key: string, color: string, title: string} | null>(null);

  const [prices, setPrices] = useState({
      total: 100.00, knowledge: 100.00, media: 100.00, capital: 100.00, health: 100.00
  });

  const [projectedChanges, setProjectedChanges] = useState({
      total: 0, knowledge: 0, media: 0, capital: 0, health: 0
  });

  const [history, setHistory] = useState<any[]>([]);
  const [marketLog, setMarketLog] = useState<{type:string, msg:string}[]>([]);
  const [inputs, setInputs] = useState(INITIAL_INPUTS);

  // AUTH STATE
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authSuccess, setAuthSuccess] = useState(""); 
  const [isRegistering, setIsRegistering] = useState(false);

  // SETTINGS STATE
  const [newPassword, setNewPassword] = useState("");
  const [passMsg, setPassMsg] = useState("");

  const [showHistory, setShowHistory] = useState(false);
  const nameInputRef = useRef<HTMLInputElement>(null);
  
  const historyModalRef = useRef<HTMLDivElement>(null);
  const historyBtnRef = useRef<HTMLButtonElement>(null);
  const chartModalRef = useRef<HTMLDivElement>(null);

  // --- 1. AUTH ---
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoadingAuth(false);
      if (!currentUser) {
          setHistory([]);
          setPrices({ total: 100, knowledge: 100, media: 100, capital: 100, health: 100 });
          setInputs(INITIAL_INPUTS);
          setWeights(DEFAULT_WEIGHTS);
      }
    });
    return () => unsubscribe();
  }, []);

  // --- 2. CARGA DE DATOS ---
  useEffect(() => {
    if (!user) return;
    setLoadingData(true);

    const q = query(collection(db, 'artifacts', appId, 'users', user.uid, 'market_data'));
    const unsubHistory = onSnapshot(q, (snapshot) => {
        const docs = snapshot.docs.map(d => {
            const data = d.data();
            return {
                id: d.id, ...data,
                priceKnowledge: data.priceKnowledge || data.price || 100,
                priceMedia: data.priceMedia || data.price || 100,
                priceCapital: data.priceCapital || data.price || 100,
                priceHealth: data.priceHealth || data.price || 100,
            };
        });
        docs.sort((a:any,b:any) => new Date(a.date).getTime() - new Date(b.date).getTime());

        if(docs.length > 0) { 
            setHistory(docs); 
            const last = docs[docs.length-1];
            setPrices({
                total: last.price,
                knowledge: last.priceKnowledge,
                media: last.priceMedia,
                capital: last.priceCapital,
                health: last.priceHealth
            });
        } else { 
            setHistory([{ date: new Date().toISOString(), price: 100.00, change: 0, priceKnowledge:100, priceMedia:100, priceCapital:100, priceHealth:100 }]); 
            setPrices({ total: 100, knowledge: 100, media: 100, capital: 100, health: 100 });
        }
        setLoadingData(false);
    });

    const loadSettings = async () => {
        const docRef = doc(db, 'artifacts', appId, 'users', user.uid, 'settings', 'algorithm');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            setWeights({...DEFAULT_WEIGHTS, ...docSnap.data()});
        }
    };
    loadSettings();

    return () => unsubHistory();
  }, [user]);

  // --- 3. ALGORITMO ---
  useEffect(() => {
      let k = 0; let m = 0; let c = 0; let h = 0;
      
      k += (inputs.studyHours - TARGETS.deepWork) * weights.studyHour;
      if (inputs.readingPages) k += inputs.readingPages * weights.readingPage;
      if (inputs.examGrade !== '' && inputs.examGrade !== null) {
          const g = parseFloat(inputs.examGrade);
          const w = inputs.examWeight || 20; 
          k += (g - 5) * (w / 100) * weights.examImpact; 
      }
      m += (inputs.posts - TARGETS.posts) * weights.postUpload;
      if(inputs.igReachVar) m += parseFloat(inputs.igReachVar) * weights.igReach;
      if(inputs.igEngageVar) m += parseFloat(inputs.igEngageVar) * weights.igEngage;
      if(inputs.igFollowersVar) m += parseFloat(inputs.igFollowersVar) * weights.igFollowers;
      if (inputs.sales >= 0) c += (inputs.sales - TARGETS.sales) * weights.retailUnitVolatility;
      if (inputs.monthlyIncome && inputs.monthlyExpenses) {
          const inc = parseFloat(inputs.monthlyIncome);
          const exp = parseFloat(inputs.monthlyExpenses);
          if (inc > 0) {
              const savingsRate = ((inc - exp) / inc);
              c += savingsRate * weights.financeImpact;
          }
      }
      if (inputs.gym) h += weights.gymSession;
      if (!inputs.goodSleep) h += weights.sleepPenalty;
      if (inputs.dopamineMinutes > 0) h += inputs.dopamineMinutes * weights.dopaminePerMinute;
      
      const total = k + m + c + h;
      setProjectedChanges({ total: total, knowledge: k, media: m, capital: c, health: h });
  }, [inputs, weights]);

  useEffect(() => { if (isEditingName && nameInputRef.current) nameInputRef.current.focus(); }, [isEditingName]);

  const saveWeights = async () => {
      if(!user) return;
      setIsSavingWeights(true);
      try {
          await setDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'settings', 'algorithm'), weights);
          setEditingCategory(null);
      } catch(e) {
          alert("Error guardando configuración.");
      }
      setIsSavingWeights(false);
  };

  const handleAuth = async (e: React.FormEvent) => { e.preventDefault(); setAuthError(""); setAuthSuccess(""); try { if (isRegistering) await createUserWithEmailAndPassword(auth, email, password); else await signInWithEmailAndPassword(auth, email, password); } catch (err: any) { setAuthError(err.message); } };
  const handleForgotPassword = async () => { if(!email) { setAuthError("⚠️ Primero escribe tu EMAIL en la casilla de arriba."); return; } try { await sendPasswordResetEmail(auth, email); setAuthSuccess(`CORREO ENVIADO A: ${email}`); setAuthError(""); } catch (err: any) { setAuthError("Error: " + err.message); } };
  const handleUpdatePassword = async () => { if(!user || !newPassword) return; setPassMsg(""); try { await updatePassword(user, newPassword); setPassMsg("SUCCESS: Contraseña actualizada correctamente."); setNewPassword(""); } catch (err:any) { if(err.code === 'auth/requires-recent-login') { setPassMsg("ERROR: Por seguridad, cierra sesión y vuelve a entrar para cambiar la clave."); } else { setPassMsg("ERROR: " + err.message); } } };
  const handleLogout = () => { signOut(auth); setView('dashboard'); };
  const cleanInputs = () => { setInputs({ ...INITIAL_INPUTS }); };
  const saveSession = async () => { if(!user) return; const now = new Date(); const newTotal = prices.total * (1 + projectedChanges.total/100); const newKnowledge = prices.knowledge * (1 + projectedChanges.knowledge/100); const newMedia = prices.media * (1 + projectedChanges.media/100); const newCapital = prices.capital * (1 + projectedChanges.capital/100); const newHealth = prices.health * (1 + projectedChanges.health/100); try { await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'market_data'), { date: now.toISOString(), price: parseFloat(newTotal.toFixed(2)), priceKnowledge: parseFloat(newKnowledge.toFixed(2)), priceMedia: parseFloat(newMedia.toFixed(2)), priceCapital: parseFloat(newCapital.toFixed(2)), priceHealth: parseFloat(newHealth.toFixed(2)), change: projectedChanges.total, }); setMarketLog(p => [{type:'up', msg: `Cierre: ${newTotal.toFixed(2)}`}, ...p]); cleanInputs(); } catch (e) { alert("Error guardando."); } };
  const hardResetData = async () => { if(!confirm("⚠️ ¿BORRAR TODO (FÁBRICA)? Esta acción no se puede deshacer.")) return; if(!user) return; const q = query(collection(db, 'artifacts', appId, 'users', user.uid, 'market_data')); const snapshot = await getDocs(q); await Promise.all(snapshot.docs.map(d => deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'market_data', d.id)))); setPrices({ total: 100, knowledge: 100, media: 100, capital: 100, health: 100 }); setHistory([]); cleanInputs(); };
  
  // FILTRADO Y CÁLCULOS
  const getFilteredHistory = () => { if (!history.length) return []; if (timeRange === 'MAX') return history; const sliceSize = timeRange === '1D' ? Math.min(20, history.length) : timeRange === '1S' ? Math.min(50, history.length) : history.length; return history.slice(-Math.max(2, sliceSize)); };
  const filteredData = getFilteredHistory();
  
  const calculateGrowth = (key: string) => { 
      if (filteredData.length < 2) return 0; 
      const start = filteredData[0][key]; 
      const end = filteredData[filteredData.length - 1][key]; 
      if (!start || start === 0) return 0; 
      return ((end - start) / start) * 100; 
  };
  
  const growthTotal = calculateGrowth('price');
  const growthKnowledge = calculateGrowth('priceKnowledge');
  const growthMedia = calculateGrowth('priceMedia');
  const growthCapital = calculateGrowth('priceCapital');
  const growthHealth = calculateGrowth('priceHealth');

  useEffect(() => { const handleClickOutside = (event: MouseEvent) => { if (showHistory && historyModalRef.current && !historyModalRef.current.contains(event.target as Node) && historyBtnRef.current && !historyBtnRef.current.contains(event.target as Node)) { setShowHistory(false); } if (expandedChart && chartModalRef.current && !chartModalRef.current.contains(event.target as Node)) { setExpandedChart(null); } }; document.addEventListener("mousedown", handleClickOutside); return () => document.removeEventListener("mousedown", handleClickOutside); }, [showHistory, expandedChart]);

  if (loadingAuth) return <div className="h-screen bg-black flex items-center justify-center text-emerald-500 font-mono">CARGANDO HOLDING...</div>;

  // --- LOGIN REDISEÑADO (V10.6 - LIMPIO & SIN ERRORES) ---
  if (!user) {
    return (
      <div className="fixed inset-0 w-full h-full bg-[#050505] flex items-center justify-center font-mono text-slate-200 z-50 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-900/20 via-[#050505] to-[#050505]">
        <div className="w-full max-w-md bg-slate-900/30 p-10 rounded-3xl border border-slate-800/50 shadow-2xl backdrop-blur-2xl relative overflow-hidden">
          
          <h1 className="text-5xl font-black text-center text-white mb-10 tracking-tighter drop-shadow-lg">ME INC.</h1>
          
          {/* TOGGLE */}
          <div className="flex bg-black/40 rounded-full p-2 mb-8 border border-slate-800/50 gap-2">
              <button onClick={()=>{setIsRegistering(false); setAuthError(""); setAuthSuccess("");}} className={`flex-1 py-3 text-xs font-bold rounded-full transition-all duration-300 ${!isRegistering ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/20' : 'text-slate-500 hover:text-slate-300'}`}>LOGIN</button>
              <button onClick={()=>{setIsRegistering(true); setAuthError(""); setAuthSuccess("");}} className={`flex-1 py-3 text-xs font-bold rounded-full transition-all duration-300 ${isRegistering ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20' : 'text-slate-500 hover:text-slate-300'}`}>REGISTRO</button>
          </div>

          <form onSubmit={handleAuth} className="space-y-5">
            <div className="group/input">
              <input type="email" value={email} onChange={e=>setEmail(e.target.value)} className="w-full bg-black/50 border border-slate-800 rounded-xl p-4 text-sm text-white focus:border-emerald-500 focus:bg-black transition-all outline-none placeholder:text-slate-600" placeholder="Email Corporativo"/>
            </div>
            <div className="group/input">
              <input type="password" value={password} onChange={e=>setPassword(e.target.value)} className="w-full bg-black/50 border border-slate-800 rounded-xl p-4 text-sm text-white focus:border-emerald-500 focus:bg-black transition-all outline-none placeholder:text-slate-600" placeholder="Clave de Acceso"/>
            </div>
            
            {authError && <div className="text-rose-400 text-xs p-3 bg-rose-950/20 border border-rose-900/50 rounded-xl flex items-center gap-2"><ShieldAlert size={14}/> {authError}</div>}
            {authSuccess && <div className="text-emerald-400 text-xs p-3 bg-emerald-950/20 border border-emerald-900/50 rounded-xl flex items-center gap-2"><Mail size={14}/> {authSuccess}</div>}
            
            <button type="submit" className={`w-full text-white font-bold py-4 rounded-xl shadow-xl active:scale-95 transition-all duration-200 mt-2 ${isRegistering ? 'bg-gradient-to-r from-blue-700 to-blue-600 hover:to-blue-500' : 'bg-gradient-to-r from-emerald-700 to-emerald-600 hover:to-emerald-500'}`}>
                {isRegistering ? 'INICIAR ALTA' : 'ACCEDER AL SISTEMA'}
            </button>
          </form>
          
          {/* BOTÓN RECUPERAR CORREGIDO */}
          {!isRegistering && (
              <div className="mt-6 text-center">
                  <button onClick={handleForgotPassword} className="text-xs font-medium text-slate-500 hover:text-emerald-400 transition-colors flex items-center justify-center gap-2 w-full py-2">
                      <HelpCircle size={12}/> ¿Has olvidado tu contraseña?
                  </button>
              </div>
          )}
        </div>
      </div>
    );
  }

  const Header = () => (
      <header className="h-14 border-b border-slate-800 bg-slate-900/40 flex items-center justify-between px-6 shrink-0 backdrop-blur-md sticky top-0 z-40">
        <div className="flex items-center gap-6"><h1 className="text-2xl font-black text-white flex items-center gap-2 tracking-tighter">{companyName} <span className="bg-slate-800 text-[10px] px-2 py-1 rounded text-slate-500">HOLDING</span></h1>{view === 'dashboard' && (<div className="flex items-end gap-3"><span className="text-3xl font-bold text-white leading-none">{prices.total.toFixed(2)}</span><span className={`text-sm font-bold ${growthTotal>=0?'text-emerald-400':'text-rose-500'}`}>{growthTotal>0?'+':''}{growthTotal.toFixed(2)}%</span></div>)}</div>
        <div className="flex items-center gap-3">{view === 'dashboard' ? (<><div className="bg-slate-900 rounded p-1 flex gap-1 border border-slate-800 mr-2">{['1D','1S','1M','MAX'].map(r => (<button key={r} onClick={()=>setTimeRange(r)} className={`px-3 py-1 text-[10px] font-bold rounded transition-all ${timeRange===r ? 'bg-slate-700 text-white' : 'text-slate-500 hover:text-slate-300'}`}>{r}</button>))}</div><button ref={historyBtnRef} onClick={()=>setShowHistory(!showHistory)} className={`p-2 rounded border transition-all ${showHistory?'bg-slate-700 text-white':'bg-slate-900 border-slate-800 text-slate-500'}`}><Calendar size={16}/></button><button onClick={()=>setView('settings')} className="p-2 rounded border bg-slate-900 border-slate-800 hover:bg-slate-800 text-slate-400 transition-all"><Settings size={16}/></button></>) : (<button onClick={()=>setView('dashboard')} className="flex items-center gap-2 px-4 py-2 rounded border bg-emerald-600 border-emerald-500 hover:bg-emerald-500 text-white font-bold text-xs transition-all"><Home size={14}/> VOLVER AL DASHBOARD</button>)}</div>
      </header>
  );

  if (view === 'dashboard') {
      return (
        <div className="h-screen w-full bg-[#09090b] text-slate-200 font-mono flex flex-col overflow-hidden">
          <Header />
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-0 overflow-y-auto lg:overflow-hidden relative">
            <div className="col-span-1 lg:col-span-8 bg-slate-950 border-r border-slate-800 flex flex-col h-auto lg:h-full overflow-hidden">
                <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-6">
                    <div onClick={() => setExpandedChart({key: 'price', color: '#34d399', title: 'HOLDING TOTAL'})} className="h-64 lg:h-80 bg-slate-900/20 rounded-xl border border-slate-800 p-4 shadow-inner relative cursor-pointer hover:border-slate-600 transition-colors group">
                        <div className="absolute top-4 left-4 z-10 flex items-center gap-2"><span className="bg-slate-800 text-[10px] px-2 py-1 rounded text-white font-bold border border-slate-700 flex items-center gap-1 group-hover:bg-slate-700">HOLDING TOTAL <Maximize2 size={10}/></span></div>
                        <ResponsiveContainer width="100%" height="100%"><AreaChart data={filteredData}><defs><linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#34d399" stopOpacity={0.3}/><stop offset="95%" stopColor="#34d399" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} /><XAxis dataKey="date" hide /><YAxis domain={['auto', 'auto']} stroke="#475569" tick={{fontSize:10}} tickFormatter={(val)=>val.toFixed(2)}/><Tooltip contentStyle={{backgroundColor:'#020617', borderColor:'#334155', color:'#f8fafc'}} labelFormatter={(label) => formatDate(label as string)} formatter={(val:number)=>[val.toFixed(2), 'Precio']}/><Area type="monotone" dataKey="price" stroke="#34d399" fillOpacity={1} fill="url(#colorTotal)" strokeWidth={2} /></AreaChart></ResponsiveContainer>
                    </div>
                    <div className="grid grid-cols-2 gap-3 pb-4">
                        <div onClick={() => setExpandedChart({key: 'priceKnowledge', color: '#60a5fa', title: 'ME KNOWLEDGE'})} className="h-40 bg-slate-900/10 rounded-xl border border-blue-900/30 p-4 relative group hover:border-blue-500 transition-colors cursor-pointer"><div className="flex justify-between items-start mb-2"><div><h4 className="text-[10px] font-bold text-blue-400 flex items-center gap-2 uppercase"><BookOpen size={12}/> ME KNOWLEDGE <Maximize2 size={10} className="opacity-0 group-hover:opacity-100"/></h4><span className="text-xl font-bold text-white">{prices.knowledge.toFixed(2)}</span></div><span className={`text-xs font-bold ${growthKnowledge>=0?'text-blue-400':'text-rose-500'}`}>{growthKnowledge>0?'+':''}{growthKnowledge.toFixed(2)}%</span></div><div className="h-20 w-full"><ResponsiveContainer width="100%" height="100%"><AreaChart data={filteredData}><defs><linearGradient id="colorKnow" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#60a5fa" stopOpacity={0.3}/><stop offset="95%" stopColor="#60a5fa" stopOpacity={0}/></linearGradient></defs><Area type="monotone" dataKey="priceKnowledge" stroke="#60a5fa" fill="url(#colorKnow)" strokeWidth={2} dot={false} /></AreaChart></ResponsiveContainer></div></div>
                        <div onClick={() => setExpandedChart({key: 'priceMedia', color: '#c084fc', title: 'ME MEDIA'})} className="h-40 bg-slate-900/10 rounded-xl border border-purple-900/30 p-4 relative group hover:border-purple-500 transition-colors cursor-pointer"><div className="flex justify-between items-start mb-2"><div><h4 className="text-[10px] font-bold text-purple-400 flex items-center gap-2 uppercase"><Monitor size={12}/> ME MEDIA <Maximize2 size={10} className="opacity-0 group-hover:opacity-100"/></h4><span className="text-xl font-bold text-white">{prices.media.toFixed(2)}</span></div><span className={`text-xs font-bold ${growthMedia>=0?'text-purple-400':'text-rose-500'}`}>{growthMedia>0?'+':''}{growthMedia.toFixed(2)}%</span></div><div className="h-20 w-full"><ResponsiveContainer width="100%" height="100%"><AreaChart data={filteredData}><defs><linearGradient id="colorMedia" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#c084fc" stopOpacity={0.3}/><stop offset="95%" stopColor="#c084fc" stopOpacity={0}/></linearGradient></defs><Area type="monotone" dataKey="priceMedia" stroke="#c084fc" fill="url(#colorMedia)" strokeWidth={2} dot={false} /></AreaChart></ResponsiveContainer></div></div>
                        <div onClick={() => setExpandedChart({key: 'priceCapital', color: '#fbbf24', title: 'ME CAPITAL'})} className="h-40 bg-slate-900/10 rounded-xl border border-amber-900/30 p-4 relative group hover:border-amber-500 transition-colors cursor-pointer"><div className="flex justify-between items-start mb-2"><div><h4 className="text-[10px] font-bold text-amber-400 flex items-center gap-2 uppercase"><Coins size={12}/> ME CAPITAL <Maximize2 size={10} className="opacity-0 group-hover:opacity-100"/></h4><span className="text-xl font-bold text-white">{prices.capital.toFixed(2)}</span></div><span className={`text-xs font-bold ${growthCapital>=0?'text-amber-400':'text-rose-500'}`}>{growthCapital>0?'+':''}{growthCapital.toFixed(2)}%</span></div><div className="h-20 w-full"><ResponsiveContainer width="100%" height="100%"><AreaChart data={filteredData}><defs><linearGradient id="colorCap" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#fbbf24" stopOpacity={0.3}/><stop offset="95%" stopColor="#fbbf24" stopOpacity={0}/></linearGradient></defs><Area type="monotone" dataKey="priceCapital" stroke="#fbbf24" fill="url(#colorCap)" strokeWidth={2} dot={false} /></AreaChart></ResponsiveContainer></div></div>
                        <div onClick={() => setExpandedChart({key: 'priceHealth', color: '#34d399', title: 'ME HEALTH'})} className="h-40 bg-slate-900/10 rounded-xl border border-emerald-900/30 p-4 relative group hover:border-emerald-500 transition-colors cursor-pointer"><div className="flex justify-between items-start mb-2"><div><h4 className="text-[10px] font-bold text-emerald-400 flex items-center gap-2 uppercase"><HeartPulse size={12}/> ME HEALTH <Maximize2 size={10} className="opacity-0 group-hover:opacity-100"/></h4><span className="text-xl font-bold text-white">{prices.health.toFixed(2)}</span></div><span className={`text-xs font-bold ${growthHealth>=0?'text-emerald-400':'text-rose-500'}`}>{growthHealth>0?'+':''}{growthHealth.toFixed(2)}%</span></div><div className="h-20 w-full"><ResponsiveContainer width="100%" height="100%"><AreaChart data={filteredData}><defs><linearGradient id="colorHealth" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#34d399" stopOpacity={0.3}/><stop offset="95%" stopColor="#34d399" stopOpacity={0}/></linearGradient></defs><Area type="monotone" dataKey="priceHealth" stroke="#34d399" fill="url(#colorHealth)" strokeWidth={2} dot={false} /></AreaChart></ResponsiveContainer></div></div>
                    </div>
                </div>
            </div>
            <div className="col-span-1 lg:col-span-4 bg-[#0c0a09] border-t lg:border-t-0 lg:border-l border-slate-800 h-auto lg:h-full overflow-hidden flex flex-col">
                <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-6">
                    <div className="flex justify-between items-center border-b border-slate-800 pb-2"><h2 className="text-xs font-black text-white tracking-widest flex items-center gap-2">TERMINAL DE ÓRDENES</h2><button onClick={cleanInputs} className="text-[10px] text-slate-500 hover:text-white flex items-center gap-1 bg-slate-900 px-2 py-1 rounded border border-slate-800"><Eraser size={12}/> LIMPIAR</button></div>
                    <div className="bg-slate-900 p-3 rounded border border-blue-900/50 text-center"><span className="text-[10px] font-bold text-slate-400 uppercase">IMPACTO ESTIMADO DE SESIÓN</span><div className={`text-2xl font-black ${projectedChanges.total >= 0 ? 'text-blue-400' : 'text-rose-500'}`}>{projectedChanges.total > 0 ? '+' : ''}{projectedChanges.total.toFixed(2)}%</div></div>
                    <div className="space-y-4">
                        <div className="flex justify-between items-center"><h3 className="text-[10px] font-bold text-blue-500 uppercase tracking-wider">1. KNOWLEDGE</h3><span className={`text-[10px] font-bold ${projectedChanges.knowledge >= 0 ? 'text-blue-400' : 'text-rose-500'}`}>Est: {projectedChanges.knowledge.toFixed(2)}%</span></div>
                        <div className="bg-slate-900/50 p-3 rounded border border-slate-800"><div className="flex justify-between mb-2 text-xs"><span className="text-blue-400 font-bold flex items-center gap-2"><BookOpen size={14}/> Deepwork (Min: 1h)</span><span className="font-mono">{inputs.studyHours}h</span></div><input type="range" min="0" max="12" step="0.5" value={inputs.studyHours} onChange={e=>setInputs({...inputs, studyHours: parseFloat(e.target.value)})} className="w-full accent-blue-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"/></div>
                        <div className="grid grid-cols-2 gap-3"><input type="number" placeholder="Nota Examen" value={inputs.examGrade} onChange={e=>setInputs({...inputs, examGrade: e.target.value})} className="bg-slate-950 border border-slate-700 rounded px-3 py-2 text-xs text-white placeholder:text-slate-600 focus:border-blue-500 outline-none"/><input type="number" placeholder="Peso % (20)" value={inputs.examWeight} onChange={e=>setInputs({...inputs, examWeight: parseFloat(e.target.value)})} className="bg-slate-950 border border-slate-700 rounded px-3 py-2 text-xs text-white placeholder:text-slate-600 focus:border-blue-500 outline-none text-center"/></div>
                    </div>
                    <div className="space-y-4">
                        <div className="flex justify-between items-center"><h3 className="text-[10px] font-bold text-purple-500 uppercase tracking-wider">2. MEDIA</h3><span className={`text-[10px] font-bold ${projectedChanges.media >= 0 ? 'text-purple-400' : 'text-rose-500'}`}>Est: {projectedChanges.media.toFixed(2)}%</span></div>
                        <div className="bg-slate-900/50 p-3 rounded border border-slate-800"><div className="flex justify-between mb-2 text-xs"><span className="text-purple-400 font-bold"><Instagram size={14}/> Posts (Obj: 1)</span><span className="font-mono">{inputs.posts}</span></div><div className="flex gap-1"><button onClick={()=>setInputs({...inputs, posts: Math.max(0, inputs.posts-1)})} className="bg-slate-800 flex-1 rounded hover:bg-slate-700">-</button><button onClick={()=>setInputs({...inputs, posts: inputs.posts+1})} className="bg-purple-900/30 flex-1 rounded text-purple-400 hover:bg-purple-900/50">+</button></div></div>
                        <div className="grid grid-cols-3 gap-2"><input type="number" placeholder="% Alcance" value={inputs.igReachVar} onChange={e=>setInputs({...inputs, igReachVar: e.target.value})} className="bg-slate-950 border border-slate-700 rounded px-2 py-2 text-xs text-white placeholder:text-slate-600 focus:border-purple-500 outline-none text-center"/><input type="number" placeholder="% Interact." value={inputs.igEngageVar} onChange={e=>setInputs({...inputs, igEngageVar: e.target.value})} className="bg-slate-950 border border-slate-700 rounded px-2 py-2 text-xs text-white placeholder:text-slate-600 focus:border-purple-500 outline-none text-center"/><input type="number" placeholder="Net. Seg." value={inputs.igFollowersVar} onChange={e=>setInputs({...inputs, igFollowersVar: e.target.value})} className="bg-slate-950 border border-slate-700 rounded px-2 py-2 text-xs text-white placeholder:text-slate-600 focus:border-purple-500 outline-none text-center"/></div>
                    </div>
                    <div className="space-y-4">
                        <div className="flex justify-between items-center"><h3 className="text-[10px] font-bold text-amber-500 uppercase tracking-wider">3. CAPITAL</h3><span className={`text-[10px] font-bold ${projectedChanges.capital >= 0 ? 'text-amber-400' : 'text-rose-500'}`}>Est: {projectedChanges.capital.toFixed(2)}%</span></div>
                        <div className="bg-slate-900/50 p-3 rounded border border-slate-800"><div className="flex justify-between mb-2 text-xs"><span className="text-amber-400 font-bold"><ShoppingBag size={14}/> Ventas</span><span className="font-mono">{inputs.sales}</span></div><div className="flex gap-1"><button onClick={()=>setInputs({...inputs, sales: Math.max(0, inputs.sales-1)})} className="bg-slate-800 flex-1 rounded hover:bg-slate-700 font-bold">-</button><button onClick={()=>setInputs({...inputs, sales: inputs.sales+1})} className="bg-amber-900/30 flex-1 rounded text-amber-400 hover:bg-amber-900/50 font-bold">+</button></div></div>
                        <div className="grid grid-cols-2 gap-3"><div className="relative"><DollarSign size={10} className="absolute left-2 top-2.5 text-slate-500"/><input type="number" placeholder="Ingresos" value={inputs.monthlyIncome} onChange={e=>setInputs({...inputs, monthlyIncome: e.target.value})} className="w-full bg-slate-950 border border-slate-700 rounded pl-6 pr-2 py-2 text-xs text-emerald-400 placeholder:text-slate-600 focus:border-emerald-500 outline-none"/></div><div className="relative"><DollarSign size={10} className="absolute left-2 top-2.5 text-slate-500"/><input type="number" placeholder="Gastos" value={inputs.monthlyExpenses} onChange={e=>setInputs({...inputs, monthlyExpenses: e.target.value})} className="w-full bg-slate-950 border border-slate-700 rounded pl-6 pr-2 py-2 text-xs text-rose-400 placeholder:text-slate-600 focus:border-rose-500 outline-none"/></div></div>
                    </div>
                    <div className="space-y-4 pb-20">
                        <div className="flex justify-between items-center"><h3 className="text-[10px] font-bold text-emerald-500 uppercase tracking-wider">4. HEALTH</h3><span className={`text-[10px] font-bold ${projectedChanges.health >= 0 ? 'text-emerald-400' : 'text-rose-500'}`}>Est: {projectedChanges.health.toFixed(2)}%</span></div>
                        <div className="grid grid-cols-2 gap-3"><button onClick={()=>setInputs({...inputs, gym: !inputs.gym})} className={`p-3 rounded border font-bold text-[10px] flex items-center justify-center gap-2 transition-all ${inputs.gym?'bg-emerald-600 text-white border-emerald-500':'bg-slate-900 text-slate-500 border-slate-800 hover:border-emerald-800'}`}><Dumbbell size={14}/> ENTRENAMIENTO</button><button onClick={()=>setInputs({...inputs, goodSleep: !inputs.goodSleep})} className={`p-3 rounded border font-bold text-[10px] flex items-center justify-center gap-2 transition-all ${inputs.goodSleep?'bg-indigo-600 text-white border-indigo-500':'bg-rose-900/20 text-rose-500 border-rose-900'}`}><Brain size={14}/> SUEÑO OK</button></div>
                        <div className="bg-rose-950/20 border border-rose-900/50 rounded p-3 flex items-center gap-3"><AlertCircle size={14} className="text-rose-500 animate-pulse"/><div className="flex-1"><label className="text-[9px] font-bold text-rose-500 uppercase block mb-1">FUGA DE DOPAMINA (MINUTOS)</label><input type="number" value={inputs.dopamineMinutes} onChange={e=>setInputs({...inputs, dopamineMinutes: Math.max(0, parseInt(e.target.value))})} className="w-full bg-slate-950 border border-rose-900/50 rounded px-2 py-1 text-xs text-white"/></div></div>
                    </div>
                </div>
                <div className="p-6 border-t border-slate-800 bg-[#0c0a09]"><button onClick={saveSession} className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-4 rounded-lg shadow-lg shadow-emerald-900/20 flex items-center justify-center gap-2 active:scale-95 transition-all"><Save size={20}/> CERRAR MERCADO (EJECUTAR)</button></div>
            </div>
            {showHistory && (<div className="fixed inset-0 z-50 flex items-start justify-end pr-20 pt-20"><div ref={historyModalRef} className="w-80 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl p-4 max-h-[80vh] overflow-y-auto"><h4 className="text-xs font-bold text-slate-500 mb-2 border-b border-slate-800 pb-2">HISTORIAL COMPLETO</h4>{history.slice().reverse().map((h,i) => (<div key={i} className="flex justify-between text-xs py-2 border-b border-slate-800/50"><span className="text-slate-400">{formatDate(h.date)}</span><span className={h.change>=0?'text-emerald-400':'text-rose-400'}>{h.change > 0 ? '+' : ''}{h.change.toFixed(2)}%</span><span className="text-white font-bold">{h.price.toFixed(2)}</span></div>))}</div></div>)}
            {expandedChart && (<div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-10"><div ref={chartModalRef} className="w-full h-full bg-slate-900 border border-slate-700 rounded-2xl p-6 relative flex flex-col"><button onClick={()=>setExpandedChart(null)} className="absolute top-4 right-4 p-2 bg-slate-800 rounded hover:bg-slate-700 text-white z-50"><X size={20}/></button><h2 className="text-2xl font-black text-white mb-4 flex items-center gap-3"><span className="w-3 h-3 rounded-full" style={{backgroundColor: expandedChart.color}}></span>{expandedChart.title} - ANÁLISIS DETALLADO</h2><div className="flex-1 w-full min-h-0"><ResponsiveContainer width="100%" height="100%"><AreaChart data={filteredData}><defs><linearGradient id="colorExpand" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={expandedChart.color} stopOpacity={0.3}/><stop offset="95%" stopColor={expandedChart.color} stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" stroke="#1e293b" /><XAxis dataKey="date" stroke="#475569" tickFormatter={(str) => formatDate(str as string)}/><YAxis domain={['auto', 'auto']} stroke="#475569" tickFormatter={(val)=>val.toFixed(2)}/><Tooltip contentStyle={{backgroundColor:'#020617', borderColor:'#334155', color:'#f8fafc'}} labelFormatter={(label) => formatDate(label as string)}/><Area type="monotone" dataKey={expandedChart.key} stroke={expandedChart.color} fill="url(#colorExpand)" strokeWidth={3} /><Brush dataKey="date" height={30} stroke={expandedChart.color} fill="#0f172a" /></AreaChart></ResponsiveContainer></div></div></div>)}
          </div>
        </div>
      );
  }

  // --- VISTA AJUSTES (FIXED) ---
  return (
      <div className="fixed inset-0 w-full h-full bg-[#09090b] text-slate-200 font-mono flex flex-col overflow-auto">
          <Header />
          <div className="flex-1 p-8 flex flex-col items-center">
              <div className="w-full max-w-2xl space-y-6">
                  {!editingCategory && (
                      <>
                        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6"><h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2"><UserIcon size={20} className="text-blue-500"/> PERFIL DE OPERADOR</h3><div className="space-y-4"><div><label className="text-[10px] font-bold text-slate-500 uppercase">ID DE USUARIO</label><div className="font-mono text-xs text-slate-300 bg-slate-950 p-2 rounded border border-slate-800 mt-1 break-all">{user.uid}</div></div><div><label className="text-[10px] font-bold text-slate-500 uppercase">EMAIL VINCULADO</label><div className="font-mono text-sm text-slate-300 bg-slate-950 p-2 rounded border border-slate-800 mt-1">{user.email}</div></div></div></div>
                        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6"><h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2"><Lock size={20} className="text-emerald-500"/> SEGURIDAD</h3><div className="space-y-3"><label className="text-[10px] font-bold text-slate-500 uppercase">CAMBIAR CONTRASEÑA (SESIÓN RECIENTE)</label><div className="flex gap-2"><div className="relative flex-1"><Key size={14} className="absolute left-3 top-3 text-slate-500"/><input type="password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} placeholder="Nueva contraseña" className="w-full bg-slate-950 border border-slate-700 rounded p-2 pl-9 text-sm text-white focus:border-emerald-500 outline-none"/></div><button onClick={handleUpdatePassword} className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 rounded font-bold text-xs transition-all">ACTUALIZAR</button></div>{passMsg && <div className={`text-xs p-2 rounded border ${passMsg.includes('ERROR') ? 'bg-rose-950/20 border-rose-900 text-rose-400' : 'bg-emerald-950/20 border-emerald-900 text-emerald-400'}`}>{passMsg}</div>}</div></div>
                        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6"><h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2"><BriefcaseIcon size={20} className="text-purple-500"/> CONFIGURACIÓN EMPRESARIAL</h3><div className="flex gap-4 items-end"><div className="flex-1"><label className="text-[10px] font-bold text-slate-500 uppercase">NOMBRE DEL HOLDING</label><input value={companyName} onChange={e=>setCompanyName(e.target.value.toUpperCase())} className="w-full bg-slate-950 border border-slate-700 rounded p-3 text-white font-bold mt-1 focus:border-purple-500 outline-none"/></div></div></div>
                        <h3 className="text-lg font-bold text-white mt-8 mb-2 flex items-center gap-2"><Cpu size={20} className="text-orange-500"/> SUITE ALGORÍTMICA</h3>
                        <div className="grid grid-cols-2 gap-4">
                            <div onClick={() => setEditingCategory('knowledge')} className="bg-slate-900 border border-blue-900/30 hover:border-blue-500 p-6 rounded-xl cursor-pointer transition-all group"><BookOpen className="text-blue-500 mb-2 group-hover:scale-110 transition-transform" size={24}/><h4 className="text-sm font-bold text-white uppercase mb-1">Knowledge</h4><p className="text-[10px] text-slate-500">Configurar pesos de estudio y lectura.</p></div>
                            <div onClick={() => setEditingCategory('media')} className="bg-slate-900 border border-purple-900/30 hover:border-purple-500 p-6 rounded-xl cursor-pointer transition-all group"><Monitor className="text-purple-500 mb-2 group-hover:scale-110 transition-transform" size={24}/><h4 className="text-sm font-bold text-white uppercase mb-1">Media</h4><p className="text-[10px] text-slate-500">Configurar impacto de redes.</p></div>
                            <div onClick={() => setEditingCategory('capital')} className="bg-slate-900 border border-amber-900/30 hover:border-amber-500 p-6 rounded-xl cursor-pointer transition-all group"><Coins className="text-amber-500 mb-2 group-hover:scale-110 transition-transform" size={24}/><h4 className="text-sm font-bold text-white uppercase mb-1">Capital</h4><p className="text-[10px] text-slate-500">Configurar volatilidad de ventas.</p></div>
                            <div onClick={() => setEditingCategory('health')} className="bg-slate-900 border border-emerald-900/30 hover:border-emerald-500 p-6 rounded-xl cursor-pointer transition-all group"><HeartPulse className="text-emerald-500 mb-2 group-hover:scale-110 transition-transform" size={24}/><h4 className="text-sm font-bold text-white uppercase mb-1">Health</h4><p className="text-[10px] text-slate-500">Configurar penalizaciones de salud.</p></div>
                        </div>
                        <div className="bg-rose-950/10 border border-rose-900/30 rounded-xl p-6 mt-8 mb-8"><h3 className="text-lg font-bold text-rose-500 mb-4 flex items-center gap-2"><ShieldAlert size={20}/> ZONA DE PELIGRO</h3><div className="flex gap-4"><button onClick={hardResetData} className="flex-1 bg-rose-950/50 border border-rose-900 hover:bg-rose-900/50 text-rose-500 font-bold py-3 rounded-lg flex items-center justify-center gap-2 transition-all text-xs md:text-sm"><Trash2 size={16}/> FORMATEAR</button><button onClick={handleLogout} className="flex-1 bg-slate-800 border border-slate-700 hover:bg-slate-700 text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 transition-all text-xs md:text-sm"><LogOut size={16}/> CERRAR SESIÓN</button></div></div>
                      </>
                  )}
                  {editingCategory && (
                      <div className="bg-slate-900 border border-slate-700 rounded-xl p-6 animate-in fade-in zoom-in duration-200">
                          <button onClick={() => setEditingCategory(null)} className="mb-4 flex items-center gap-2 text-xs font-bold text-slate-400 hover:text-white transition-colors"><ArrowLeft size={14}/> VOLVER A AJUSTES</button>
                          <h3 className="text-xl font-black text-white mb-6 uppercase flex items-center gap-2">
                              {editingCategory === 'knowledge' && <BookOpen className="text-blue-500"/>}{editingCategory === 'media' && <Monitor className="text-purple-500"/>}{editingCategory === 'capital' && <Coins className="text-amber-500"/>}{editingCategory === 'health' && <HeartPulse className="text-emerald-500"/>}
                              CONFIGURAR {editingCategory}
                          </h3>
                          <div className="space-y-4">
                              {editingCategory === 'knowledge' && (<><div><label className="text-[10px] font-bold text-blue-400 uppercase">Deepwork (Impacto por hora)</label><input type="number" value={weights.studyHour} onChange={e=>setWeights({...weights, studyHour: parseFloat(e.target.value)})} className="w-full bg-slate-950 border border-slate-700 rounded p-3 text-white font-bold mt-1"/></div><div><label className="text-[10px] font-bold text-blue-400 uppercase">Lectura (Impacto por página)</label><input type="number" value={weights.readingPage} onChange={e=>setWeights({...weights, readingPage: parseFloat(e.target.value)})} className="w-full bg-slate-950 border border-slate-700 rounded p-3 text-white font-bold mt-1"/></div><div><label className="text-[10px] font-bold text-blue-400 uppercase">Impacto Global Exámenes (Sensibilidad)</label><input type="number" value={weights.examImpact} onChange={e=>setWeights({...weights, examImpact: parseFloat(e.target.value)})} className="w-full bg-slate-950 border border-slate-700 rounded p-3 text-white font-bold mt-1"/><p className="text-[9px] text-slate-500 mt-1">Define cuánto mueve la aguja una nota. A mayor número, más sube/baja la acción con cada examen.</p></div></>)}
                              {editingCategory === 'media' && (<><div><label className="text-[10px] font-bold text-purple-400 uppercase">Posts (Impacto por unidad)</label><input type="number" value={weights.postUpload} onChange={e=>setWeights({...weights, postUpload: parseFloat(e.target.value)})} className="w-full bg-slate-950 border border-slate-700 rounded p-3 text-white font-bold mt-1"/></div><div><label className="text-[10px] font-bold text-purple-400 uppercase">Instagram Reach (Peso %)</label><input type="number" value={weights.igReach} onChange={e=>setWeights({...weights, igReach: parseFloat(e.target.value)})} className="w-full bg-slate-950 border border-slate-700 rounded p-3 text-white font-bold mt-1"/></div><div><label className="text-[10px] font-bold text-purple-400 uppercase">Instagram Engagement (Peso %)</label><input type="number" value={weights.igEngage} onChange={e=>setWeights({...weights, igEngage: parseFloat(e.target.value)})} className="w-full bg-slate-950 border border-slate-700 rounded p-3 text-white font-bold mt-1"/></div></>)}
                              {editingCategory === 'capital' && (<><div><label className="text-[10px] font-bold text-amber-400 uppercase">Ventas (Volatilidad Unitaria)</label><input type="number" value={weights.retailUnitVolatility} onChange={e=>setWeights({...weights, retailUnitVolatility: parseFloat(e.target.value)})} className="w-full bg-slate-950 border border-slate-700 rounded p-3 text-white font-bold mt-1"/></div><div><label className="text-[10px] font-bold text-amber-400 uppercase">Finanzas (% Ahorro Multiplicador)</label><input type="number" value={weights.financeImpact} onChange={e=>setWeights({...weights, financeImpact: parseFloat(e.target.value)})} className="w-full bg-slate-950 border border-slate-700 rounded p-3 text-white font-bold mt-1"/></div></>)}
                              {editingCategory === 'health' && (<><div><label className="text-[10px] font-bold text-emerald-400 uppercase">Gym (Impacto por sesión)</label><input type="number" value={weights.gymSession} onChange={e=>setWeights({...weights, gymSession: parseFloat(e.target.value)})} className="w-full bg-slate-950 border border-slate-700 rounded p-3 text-white font-bold mt-1"/></div><div><label className="text-[10px] font-bold text-rose-400 uppercase">Penalización Sueño</label><input type="number" value={weights.sleepPenalty} onChange={e=>setWeights({...weights, sleepPenalty: parseFloat(e.target.value)})} className="w-full bg-slate-950 border border-slate-700 rounded p-3 text-white font-bold mt-1"/></div><div><label className="text-[10px] font-bold text-rose-400 uppercase">Fuga Dopamina (Por Minuto)</label><input type="number" value={weights.dopaminePerMinute} onChange={e=>setWeights({...weights, dopaminePerMinute: parseFloat(e.target.value)})} className="w-full bg-slate-950 border border-slate-700 rounded p-3 text-white font-bold mt-1"/></div></>)}
                          </div>
                          <button onClick={saveWeights} className="w-full mt-6 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-lg transition-all flex items-center justify-center gap-2">{isSavingWeights ? <RefreshCw className="animate-spin" size={18}/> : <Save size={18}/>} GUARDAR CAMBIOS</button>
                      </div>
                  )}
              </div>
          </div>
      </div>
  );
};

const BriefcaseIcon = ({size, className}:{size:number, className?:string}) => (<svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><rect width="20" height="14" x="2" y="7" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>);

export default App;