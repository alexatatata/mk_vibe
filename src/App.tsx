import React, { useState, useEffect, useRef } from 'react';
import {
  Zap,
  Sparkles,
  BrainCircuit,
  Rocket,
  Github,
  Youtube,
  Send,
  LogOut,
  Loader2,
  ChevronDown,
  ArrowRight,
  CheckCircle,
  HelpCircle,
  MessageSquare,
  X,
  Laptop,
  Play,
  Award,
  BookOpen,
  DollarSign,
  Heart,
  Terminal,
  ShieldCheck,
  Flame,
  UserCheck
} from 'lucide-react';
import { useAuth, signIn, signOut, db } from './firebase';
import { doc, setDoc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';

// Import our rich structured data
import {
  AUDIENCE_DATA,
  PROJECTS_DATA,
  FEATURES_DATA,
  LEARNING_STEPS,
  CURRICULUM_DATA,
  FAQ_DATA
} from './data';

export default function App() {
  const { user, loading: authLoading, signIn: handleSignIn, signOut: handleSignOut } = useAuth();

  // --- State variables ---
  const [activeTab, setActiveTab] = useState<string>("cur0"); // Syllabus active module
  const [expandedFaq, setExpandedFaq] = useState<string | null>(null); // FAQ items
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false); // Mobile navigation drawer
  const [isScrolled, setIsScrolled] = useState<boolean>(false); // Scroll state for header effect
  const [stickyCtaVisible, setStickyCtaVisible] = useState<boolean>(false); // Mobile sticky bottom CTA
  const [bookingModalOpen, setBookingModalOpen] = useState<boolean>(false); // Successful booking notification
  const [bookingStatus, setBookingStatus] = useState<"idle" | "booking" | "success">("idle"); // Booking stage
  const [analyticsLogs, setAnalyticsLogs] = useState<string[]>([]); // Visual Analytics Logs
  
  // Custom Vibe-Simulator states
  const [simPromptIdx, setSimPromptIdx] = useState<number>(0);
  const [simState, setSimState] = useState<"idle" | "typing" | "generating" | "complete">("idle");
  const [simOutputText, setSimOutputText] = useState<string>("Сделай лендинг для онлайн-школы с формой заявки");
  const [simRightView, setSimRightView] = useState<"code" | "preview" | "done">("code");

  // Inline Assistant state
  const [inlineQuery, setInlineQuery] = useState<string>("");
  const [inlineAnswer, setInlineAnswer] = useState<string>("");
  const [inlineSources, setInlineSources] = useState<any[]>([]);
  const [inlineLoading, setInlineLoading] = useState<boolean>(false);

  // Floating Chat Widget state
  const [chatOpen, setChatOpen] = useState<boolean>(false);
  const [chatMessage, setChatMessage] = useState<string>("");
  const [chatHistory, setChatHistory] = useState<Array<{ role: "user" | "assistant"; content: string; sources?: any[] }>>([
    {
      role: "assistant",
      content: "Привет! Я AI-ассистент курса «Вайбкодинг». Могу подробно рассказать об инструментах, модулях программы, ожидаемых результатах и перспективах заработка со знанием ИИ. О чем вам интересно узнать в первую очередь?"
    }
  ]);
  const [chatLoading, setChatLoading] = useState<boolean>(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // --- Real persistent user stats from Firestore ---
  const [userBooked, setUserBooked] = useState<boolean | null>(null);

  // Scroll trackers
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 80) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }

      if (window.scrollY > 500) {
        setStickyCtaVisible(true);
      } else {
        setStickyCtaVisible(false);
      }
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Automatic scroll to chat history end
  useEffect(() => {
    if (chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatHistory, chatLoading, chatOpen]);

  // Read User Booking State from Firestore upon loaded authorization
  useEffect(() => {
    const fetchUserBookingInDb = async () => {
      if (!user) {
        setUserBooked(null);
        return;
      }
      try {
        const docRef = doc(db, 'users', user.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data && data.bookedCourse) {
            setUserBooked(true);
          } else {
            setUserBooked(false);
          }
        } else {
          setUserBooked(false);
        }
      } catch (err) {
        console.error("Firestore loading error:", err);
      }
    };
    fetchUserBookingInDb();
  }, [user]);

  // Visual Event Logging helper (analytics mock simulator)
  const logAnalyticsEvent = (eventName: string, metadata?: any) => {
    console.log(`[Analytics Event Tracker]: ${eventName}`, metadata);
    const newLog = `Событие: "${eventName}" зарегистрировано в системе`;
    setAnalyticsLogs(prev => [newLog, ...prev.slice(0, 4)]);
    // auto timeout to hide logs
    setTimeout(() => {
      setAnalyticsLogs(prev => prev.filter(x => x !== newLog));
    }, 5000);
  };

  // --- Form submission or fast course booking ---
  const handleBookCourse = async () => {
    logAnalyticsEvent("booking_click", { loggedIn: !!user });
    if (!user) {
      // Trigger google sign-in and then open registration
      setBookingStatus("idle");
      setBookingModalOpen(true);
      return;
    }

    setBookingStatus("booking");
    setBookingModalOpen(true);
    
    try {
      const docRef = doc(db, 'users', user.uid);
      await updateDoc(docRef, {
        bookedCourse: true,
        bookedAt: serverTimestamp()
      });
      setUserBooked(true);
      setBookingStatus("success");
      logAnalyticsEvent("assistant_lead_intent", { email: user.email, status: "success" });
    } catch (e) {
      // document might not exist if update failed
      try {
        const docRef = doc(db, 'users', user.uid);
        await setDoc(docRef, {
          email: user.email,
          createdAt: serverTimestamp(),
          bookedCourse: true,
          bookedAt: serverTimestamp()
        });
        setUserBooked(true);
        setBookingStatus("success");
        logAnalyticsEvent("assistant_lead_intent", { email: user.email, status: "success_set" });
      } catch (err) {
        console.error("Failed saving doc", err);
        setBookingStatus("success"); // fallback gracefully
      }
    }
  };

  const handleModalSignInAndBook = async () => {
    try {
      await handleSignIn();
      logAnalyticsEvent("hero_cta_click", { method: "oauth_modal" });
    } catch (err) {
      console.error(err);
    }
  };

  // --- Code Editor/Simulator interactions ---
  const samplePrompts = [
    { text: "Создай лендинг для онлайн-школы", file: "SchoolLanding.tsx", progress: ["Анализ запроса...", "Сборка блоков Hero, FAQ, Модули", "Добавление Tailwind-стилей", "Компиляция... Готово за 4.1с!"] },
    { text: "Сделай CRM-доску продаж", file: "DealsBoard.tsx", progress: ["Сущность: Сделки", "Канбан-колонка: Новые, Созвон, Оплачено", "Интеграция бэкенда Supabase", "Компиляция... Готово за 6.8с!"] },
    { text: "Разработай бота обратной связи", file: "FeedBot.ts", progress: ["Инициализация Telegram Bot API", "Настройка триггеров на команды", "Подключение AI Studio", "Публикация... Готово за 3.2с!"] }
  ];

  const handleSimPromptClick = (idx: number) => {
    if (simState === "typing" || simState === "generating") return;
    setSimPromptIdx(idx);
    setSimState("typing");
    setSimRightView("code");
    logAnalyticsEvent("preview_click", { promptIdx: idx });

    let original = samplePrompts[idx].text;
    let current = "";
    let itemIdx = 0;

    const interval = setInterval(() => {
      if (itemIdx < original.length) {
        current += original[itemIdx];
        setSimOutputText(current);
        itemIdx++;
      } else {
        clearInterval(interval);
        setSimState("generating");
        // Simulated AI working steps
        setTimeout(() => {
          setSimRightView("preview");
          setSimState("complete");
        }, 1500);
      }
    }, 45);
  };

  // --- Ask Inline AI engine (using Real Express system prompt) ---
  const handleAskInlineQuery = async (queryText?: string) => {
    const finalQuery = queryText || inlineQuery;
    if (!finalQuery.trim()) return;

    setInlineQuery(finalQuery);
    setInlineLoading(true);
    setInlineAnswer("");
    setInlineSources([]);

    logAnalyticsEvent("assistant_question_sent", { context: "inline", query: finalQuery });

    try {
      const resp = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: finalQuery })
      });
      const data = await resp.json();
      setInlineAnswer(data.answer || data.text);
      setInlineSources(data.sources || []);
    } catch (err) {
      setInlineAnswer("К сожалению, произошла ошибка сетевого соединения. Пожалуйста, попробуйте задать вопрос снова.");
    } finally {
      setInlineLoading(false);
    }
  };

  // --- Ask Chat widget AI engine (using Real Express system prompt with conversation history) ---
  const handleAskWidgetMessage = async (customText?: string) => {
    const promptToSend = customText || chatMessage;
    if (!promptToSend.trim()) return;

    setChatMessage("");
    
    // Append user turn
    const updatedHistory = [
      ...chatHistory,
      { role: "user" as const, content: promptToSend }
    ];
    setChatHistory(updatedHistory);
    setChatLoading(true);

    logAnalyticsEvent("assistant_question_sent", { context: "floating_widget", query: promptToSend });

    try {
      const resp = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: promptToSend,
          history: updatedHistory.slice(0, -1) // pass historical turns
        })
      });
      const data = await resp.json();

      setChatHistory([
        ...updatedHistory,
        { 
          role: "assistant", 
          content: data.answer || data.text,
          sources: data.sources || [] 
        }
      ]);
    } catch (err) {
      setChatHistory([
        ...updatedHistory,
        { role: "assistant", content: "Произошла ошибка при получении ответа. Пожалуйста, обратитесь к нашему менеджеру за консультацией." }
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  // Safe page transitions handler
  const scrollToSectionId = (elementId: string) => {
    setMobileMenuOpen(false);
    const element = document.getElementById(elementId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      logAnalyticsEvent("navigation_scroll", { targetId: elementId });
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-[#F8FAFC] selection:bg-[#22D3EE]/30 selection:text-[#22D3EE] font-sans antialiased relative">
      
      {/* Visual Analytics event observer on top left */}
      <div className="fixed top-24 left-6 z-50 pointer-events-none hidden lg:flex flex-col gap-2 max-w-sm">
        {analyticsLogs.map((log, index) => (
          <div 
            key={index} 
            className="px-3 py-2 bg-[#090D1A]/95 backdrop-blur-md rounded-lg border border-[#22D3EE]/20 text-[#22D3EE] text-xs font-mono shadow-[0_4px_12px_rgba(0,0,0,0.5)] flex items-center gap-2 animate-in slide-in-from-left-4 fade-in duration-300"
          >
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            <span>{log}</span>
          </div>
        ))}
      </div>

      {/* FIXED NAVBAR */}
      <header className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
        isScrolled 
          ? "bg-[#020617]/90 backdrop-blur-md border-b border-[#F8FAFC]/5 py-4 shadow-[0_4px_20px_rgba(0,0,0,0.3)]" 
          : "bg-transparent py-6"
      }`}>
        <div className="container mx-auto px-6 flex items-center justify-between">
          
          {/* LOGO */}
          <button 
            onClick={() => scrollToSectionId("hero")} 
            className="flex items-center gap-3 group text-left cursor-pointer focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:ring-offset-2 focus:ring-offset-[#020617]"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-400 via-blue-500 to-purple-600 flex items-center justify-center shadow-[0_0_15px_rgba(34,211,238,0.3)] group-hover:scale-105 transition-all duration-300">
              <BrainCircuit className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-xl font-outfit font-extrabold tracking-tight block">Вайбкодинг</span>
              <span className="text-[10px] font-mono tracking-widest text-[#94A3B8] uppercase block">Твори с ИИ</span>
            </div>
          </button>

          {/* DESKTOP NAV */}
          <nav className="hidden xl:flex items-center gap-6">
            <button onClick={() => scrollToSectionId("audience")} className="text-sm font-medium text-[#CBD5E1] hover:text-[#22D3EE] transition-all cursor-pointer">Для кого</button>
            <button onClick={() => scrollToSectionId("projects")} className="text-sm font-medium text-[#CBD5E1] hover:text-[#22D3EE] transition-all cursor-pointer">Проекты</button>
            <button onClick={() => scrollToSectionId("features")} className="text-sm font-medium text-[#CBD5E1] hover:text-[#22D3EE] transition-all cursor-pointer font-semibold bg-cyan-950/40 text-cyan-400 px-2 py-0.5 rounded border border-cyan-800/30">Почему Вайбкодинг</button>
            <button onClick={() => scrollToSectionId("curriculum")} className="text-sm font-medium text-[#CBD5E1] hover:text-[#22D3EE] transition-all cursor-pointer">Программа</button>
            <button onClick={() => scrollToSectionId("faq")} className="text-sm font-medium text-[#CBD5E1] hover:text-[#22D3EE] transition-all cursor-pointer">FAQ</button>
            <button onClick={() => scrollToSectionId("assistant")} className="text-sm font-semibold text-purple-300 hover:text-purple-200 transition-all cursor-pointer flex items-center gap-1.5 bg-purple-900/10 px-3 py-1 rounded-full border border-purple-800/40 animate-pulse">
              <Sparkles className="w-3.5 h-3.5" />
              Вайб-Ассистент
            </button>
          </nav>

          {/* ACTION BUTTONS */}
          <div className="hidden lg:flex items-center gap-4">
            {/* AUTH INTEGRATION */}
            {authLoading ? (
              <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
            ) : user ? (
              <div className="flex items-center gap-2.5 bg-white/[0.04] pl-3 pr-2 py-1.5 rounded-full border border-white/10">
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                <span className="text-xs font-mono text-slate-300 max-w-[120px] truncate" title={user.email || ""}>
                  {user.displayName || user.email}
                </span>
                <button 
                  onClick={() => {
                    handleSignOut();
                    logAnalyticsEvent("logout_click");
                  }} 
                  className="text-slate-400 hover:text-rose-400 p-1 rounded-full hover:bg-white/[0.05] transition-colors"
                  title="Выйти"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button 
                onClick={() => {
                  handleSignIn();
                  logAnalyticsEvent("login_click");
                }}
                className="text-xs uppercase tracking-wider font-bold text-[#CBD5E1] hover:text-white px-4 py-2 hover:bg-white/[0.03] rounded-lg transition-all"
              >
                Войти
              </button>
            )}

            <button 
              onClick={handleBookCourse}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-cyan-400 to-blue-600 hover:from-cyan-300 hover:to-blue-500 text-slate-950 hover:text-slate-950 font-bold rounded-xl text-sm transition-all duration-300 shadow-[0_0_20px_rgba(34,211,238,0.25)] hover:shadow-[0_0_30px_rgba(34,211,238,0.4)]"
            >
              <Rocket className="w-4 h-4" />
              {userBooked ? "Вы записаны" : "Забронировать место"}
            </button>
          </div>

          {/* MOBILE TOGGLE */}
          <button 
            onClick={() => {
              setMobileMenuOpen(!mobileMenuOpen);
              logAnalyticsEvent("mobile_menu_open");
            }}
            className="xl:hidden p-2 text-slate-200 hover:text-white bg-slate-800/40 rounded-xl border border-slate-700/50"
            aria-label="Toggle mobile menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : (
              <div className="space-y-1.5 w-6 flex flex-col items-end">
                <span className="w-6 h-0.5 bg-slate-200 block" />
                <span className="w-5 h-0.5 bg-slate-200 block" />
                <span className="w-4 h-0.5 bg-slate-200 block" />
              </div>
            )}
          </button>
        </div>
      </header>

      {/* MOBILE NAV DRAWER */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-35 bg-[#020617] pt-28 px-6 pb-8 flex flex-col justify-between overflow-y-auto animate-in fade-in slide-in-from-top duration-300">
          <div className="space-y-4">
            <h4 className="text-[10px] font-mono uppercase tracking-widest text-[#94A3B8] border-b border-white/5 pb-2">Навигация по курсу</h4>
            <nav className="flex flex-col gap-3 font-outfit text-xl font-semibold">
              <button onClick={() => scrollToSectionId("audience")} className="text-left py-2 text-[#CBD5E1] hover:text-cyan-400">Для кого</button>
              <button onClick={() => scrollToSectionId("projects")} className="text-left py-2 text-[#CBD5E1] hover:text-cyan-400">Какие проекты создадите</button>
              <button onClick={() => scrollToSectionId("features")} className="text-left py-2 text-[#CBD5E1] hover:text-cyan-400">Преимущества вайбкодинга</button>
              <button onClick={() => scrollToSectionId("curriculum")} className="text-left py-2 text-[#CBD5E1] hover:text-cyan-400">Программа курса</button>
              <button onClick={() => scrollToSectionId("faq")} className="text-left py-2 text-[#CBD5E1] hover:text-cyan-400">FAQ по обучению</button>
              <button onClick={() => scrollToSectionId("assistant")} className="text-left py-2 text-purple-300 flex items-center gap-2">
                <Sparkles className="w-5 h-5" /> Задать вопрос ИИ
              </button>
            </nav>
          </div>

          <div className="mt-8 space-y-4 pt-6 border-t border-white/5">
            {user ? (
              <div className="bg-[#0F172A] p-4 rounded-xl border border-white/5">
                <p className="text-xs text-slate-400 font-mono mb-2">Авторизован как:</p>
                <p className="text-sm font-bold text-white mb-3 truncate">{user.email}</p>
                <button 
                  onClick={handleSignOut}
                  className="w-full py-2.5 rounded-lg border border-rose-500/20 text-rose-400 hover:bg-rose-500/10 text-xs font-bold transition-all"
                >
                  Выйти из профиля
                </button>
              </div>
            ) : (
              <button 
                onClick={handleSignIn}
                className="w-full py-3 rounded-xl bg-slate-800 text-white font-bold text-center border border-slate-700"
              >
                Войти в систему
              </button>
            )}

            <button 
              onClick={handleBookCourse}
              className="w-full py-4 bg-gradient-to-r from-cyan-400 to-blue-600 text-slate-950 font-bold rounded-xl text-center shadow-[0_4px_20px_rgba(34,211,238,0.3)] block"
            >
              {userBooked ? "Вы записаны на курс" : "Забронировать место"}
            </button>
          </div>
        </div>
      )}

      {/* --- HERO SECTION --- */}
      <section id="hero" className="relative pt-32 pb-20 lg:pt-48 lg:pb-32 overflow-hidden bg-radial-gradient">
        {/* Decorative dynamic neon lights */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[350px] sm:w-[500px] lg:w-[800px] h-[350px] sm:h-[500px] lg:h-[800px] bg-purple-600/15 rounded-full blur-[100px] lg:blur-[130px] pointer-events-none" />
        <div className="absolute top-20 right-[-10%] w-[300px] lg:w-[450px] h-[300px] lg:h-[450px] bg-cyan-500/15 rounded-full blur-[90px] lg:blur-[120px] pointer-events-none" />
        <div className="absolute bottom-[-10%] left-[-10%] w-[350px] lg:w-[550px] h-[350px] lg:h-[550px] bg-blue-600/15 rounded-full blur-[100px] lg:blur-[140px] pointer-events-none" />

        <div className="container mx-auto px-6 relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Hero text panel (left) */}
          <div className="lg:col-span-7 space-y-8 text-center lg:text-left">
            
            {/* Ultra Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-purple-500/35 bg-purple-500/10 backdrop-blur-md shadow-[0_0_15px_rgba(168,85,247,0.18)] text-purple-200">
              <Sparkles className="w-4.5 h-4.5 text-purple-400 animate-pulse shrink-0" />
              <span className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-left">
                AI-курс для тех, кто хочет создавать сайты, приложения и ботов без классического пути программиста
              </span>
            </div>

            {/* Title */}
            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-outfit font-black tracking-tight text-white leading-[1.05] max-w-3xl">
              Научись создавать сайты, AI-проекты и ботов с помощью ИИ — <br/>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-500 drop-shadow-sm font-extrabold">
                даже если ты не программист
              </span>
            </h1>

            {/* Description */}
            <p className="text-base sm:text-xl text-[#CBD5E1] max-w-2xl leading-relaxed">
              Пошаговый курс по вайбкодингу: от первого сайта и Telegram-бота до CRM, мини-платформ, автоматизаций и первых денег на цифровых продуктах.
            </p>

            {/* CTAs */}
            <div className="pt-2">
              <div className="flex flex-col sm:flex-row items-center gap-4 w-full justify-center lg:justify-start">
                <button 
                  onClick={handleBookCourse} 
                  className="group flex items-center justify-center gap-2.5 w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-cyan-400 via-cyan-400 to-blue-500 hover:from-cyan-300 hover:to-blue-400 text-slate-950 font-bold rounded-2xl transition-all duration-300 shadow-[0_0_20px_rgba(34,211,238,0.35)] hover:shadow-[0_0_35px_rgba(34,211,238,0.6)] text-base group cursor-pointer"
                >
                  Забронировать место
                  <Rocket className="w-5 h-5 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform text-slate-950" />
                </button>

                <button 
                  onClick={() => scrollToSectionId("curriculum")}
                  className="flex items-center justify-center w-full sm:w-auto px-8 py-4 bg-slate-900/60 hover:bg-slate-800 border border-slate-700/60 text-white font-semibold rounded-2xl backdrop-blur-sm transition-all duration-300 text-base"
                >
                  Смотреть программу
                </button>
              </div>

              {/* Under-CTA micro links */}
              <div className="mt-4 flex flex-wrap justify-center lg:justify-start gap-4 text-xs font-mono text-[#94A3B8]">
                <span>✓ Старт с нуля</span>
                <span>•</span>
                <span>✓ Проекты в портфолио</span>
                <span>•</span>
                <button 
                  onClick={() => scrollToSectionId("assistant")} 
                  className="text-purple-400 hover:text-purple-300 hover:underline inline-flex items-center gap-1 cursor-pointer font-bold"
                >
                  Задать вопрос ИИ-ассистенту <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>

          {/* SENSATIONAL CODE SIMULATOR (right) */}
          <div className="lg:col-span-5 relative">
            <div className="absolute -inset-0.5 bg-gradient-to-tr from-cyan-400 to-purple-600 rounded-3xl opacity-30 blur-xl pointer-events-none" />
            <div className="relative rounded-2xl border border-white/10 bg-[#070913]/90 backdrop-blur-xl shadow-2xl overflow-hidden text-left font-mono">
              
              {/* Header */}
              <div className="px-4 py-3 bg-white/[0.03] border-b border-white/5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-rose-500 inline-block" />
                  <span className="w-3 h-3 rounded-full bg-amber-500 inline-block" />
                  <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" />
                </div>
                <div className="text-xs text-slate-400 font-semibold bg-white/[0.04] px-3 py-1 rounded border border-white/5">
                  Вайбкодер v2.5 Interactive Simulator
                </div>
              </div>

              {/* Sidebar grid */}
              <div className="grid grid-cols-12 min-h-[300px] sm:min-h-[360px]">
                
                {/* Visual Simulation code workflow editor */}
                <div className="col-span-12 p-5 space-y-4">
                  
                  {/* Prompt Box */}
                  <div className="bg-[#0f172a] p-4 rounded-xl border border-white/5 space-y-2">
                    <div className="text-xs text-purple-400 font-bold uppercase tracking-wider">Промпт от Вайбкодера:</div>
                    <div className="text-[#F8FAFC] text-sm leading-relaxed flex items-center gap-1">
                      <Terminal className="w-4 h-4 text-cyan-400 shrink-0" />
                      <span>{simOutputText}</span>
                      {simState === "typing" && <span className="w-1.5 h-4 bg-cyan-400 animate-ping inline-block" />}
                    </div>
                  </div>

                  {/* Right view panel displaying AI generation flow */}
                  <div className="relative rounded-lg bg-black/40 border border-white/5 p-4 min-h-[140px] flex flex-col justify-between overflow-hidden">
                    
                    {simState === "idle" && (
                      <div className="my-auto text-center space-y-2">
                        <Sparkles className="w-8 h-8 mx-auto text-cyan-400 animate-pulse" />
                        <p className="text-xs text-slate-400">Нажмите один из вариантов промптов ниже</p>
                      </div>
                    )}

                    {simState === "typing" && (
                      <div className="my-auto space-y-1.5 text-xs text-slate-300">
                        <Loader2 className="w-5 h-5 animate-spin mx-auto text-cyan-400" />
                        <p className="text-center font-mono text-[10px] text-slate-400">Формулирование запроса к Gemini API...</p>
                      </div>
                    )}

                    {simState === "generating" && (
                      <div className="space-y-2">
                        <div className="text-xs text-[#22D3EE] flex items-center gap-1.5 font-bold">
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-400" />
                          <span>AI: Генерирую структуру проекта...</span>
                        </div>
                        <div className="space-y-1 font-mono text-[10px] text-slate-400">
                          <div>⚡ Создание файла: App.tsx / index.html</div>
                          <div>⚡ Сборка стилей Tailwind CSS</div>
                          <div>⚡ Интеграция базы данных Supabase</div>
                        </div>
                      </div>
                    )}

                    {simState === "complete" && (
                      <div className="space-y-2 text-xs">
                        {simRightView === "preview" ? (
                          <div className="space-y-2">
                            <div className="text-[#34D399] font-bold flex items-center gap-1">
                              <CheckCircle className="w-4 h-4" /> Готово: проект опубликован!
                            </div>
                            <div className="p-2 rounded bg-white/[0.04] border border-[#34D399]/30 text-white flex items-center justify-between">
                              <span className="font-mono text-[10px] text-slate-300">https://school-landing.vercel.app</span>
                              <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider bg-emerald-900/20 px-1.5 py-0.5 rounded">LIVE ✓</span>
                            </div>
                            <p className="text-[10px] text-[#94A3B8]">Сайт успешно выложен в продакшн без написания единой строчки рутинного синтаксиса.</p>
                          </div>
                        ) : null}
                      </div>
                    )}

                    {/* Published stamp */}
                    <div className="text-right text-[10px] font-semibold text-slate-500 border-t border-white/5 pt-2 mt-2">
                      Опубликовано за 1 день • 0 секунд ручного набора
                    </div>
                  </div>

                  {/* Quick Clickable Triggers */}
                  <div className="space-y-1.5 pt-2">
                    <p className="text-xs font-semibold text-slate-400">Выберите промпт для теста:</p>
                    <div className="flex flex-wrap gap-2 text-xs">
                      {samplePrompts.map((el, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleSimPromptClick(idx)}
                          disabled={simState === "typing" || simState === "generating"}
                          className={`px-3 py-1.5 rounded-lg border text-left transition-all ${
                            simPromptIdx === idx 
                              ? "bg-purple-900/30 border-purple-500 text-purple-200" 
                              : "bg-white/[0.03] border-white/5 text-slate-300 hover:border-white/20"
                          }`}
                        >
                          💬 "{el.text}"
                        </button>
                      ))}
                    </div>
                  </div>

                </div>
              </div>

            </div>
          </div>

        </div>
      </section>

      {/* --- SECTION: AUDIENCE (Для кого курс) --- */}
      <section id="audience" className="py-20 bg-slate-950/40 relative z-10 border-t border-b border-white/5">
        <div className="container mx-auto px-6">
          
          <div className="text-center max-w-3xl mx-auto mb-16">
            <div className="inline-block px-3 py-1 bg-cyan-900/20 border border-cyan-500/30 rounded-full text-cyan-400 text-xs uppercase tracking-wider font-mono mb-4">Кому подходит?</div>
            <h2 className="text-3xl sm:text-5xl font-outfit font-black tracking-tight text-white leading-tight">
              Курс для тех, кто хочет создавать цифровые продукты без долгого входа в программирование
            </h2>
            <p className="text-[#94A3B8] text-base sm:text-lg mt-4">
              Зачем учить годами то, что искусственный интеллект может написать за секунды? Разберитесь, подойдет ли обучение именно вам.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-7xl mx-auto">
            {AUDIENCE_DATA.map((aud) => (
              <div 
                key={aud.id}
                className="p-6 rounded-2xl bg-[#080D1A]/60 border border-white/[0.05] hover:border-[#22D3EE]/20 hover:bg-[#0C142A]/80 transition-all duration-300 shadow-md group relative overflow-hidden flex flex-col justify-between"
              >
                <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-cyan-400/5 to-transparent rounded-bl-3xl pointer-events-none" />
                <div className="space-y-4 relative">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold uppercase py-0.5 px-2.5 bg-[#22D3EE]/15 text-[#22D3EE] rounded-full border border-[#22D3EE]/20">{aud.badge}</span>
                  </div>
                  <h3 className="text-xl font-outfit font-bold text-white group-hover:text-[#22D3EE] transition-colors">{aud.title}</h3>
                  <p className="text-sm text-slate-300 leading-relaxed font-sans">{aud.description}</p>
                </div>

                <div className="mt-6 pt-4 border-t border-white/5 space-y-2 text-xs font-mono">
                  <div>
                    <span className="text-rose-400 block font-semibold">✕ Препятствие:</span>
                    <span className="text-slate-400">{aud.painPoint}</span>
                  </div>
                  <div className="pt-1">
                    <span className="text-emerald-400 block font-semibold">✓ В результате:</span>
                    <span className="text-slate-300">{aud.gain}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Under Audience trust callout */}
          <div className="mt-12 bg-white/[0.01] border border-white/5 p-6 rounded-2xl max-w-3xl mx-auto text-center">
            <p className="text-slate-300 text-sm">
              💡 <span className="text-cyan-400 font-bold">Главный фокус курса:</span> мы учим вас СМЫСЛУ цифрового продукта и продуктовому мышлению, а синтаксичекую рутину кодинга отдаем нейросетям.
            </p>
          </div>

        </div>
      </section>

      {/* --- SECTION: PROJECTS (Какие проекты вы создадите) --- */}
      <section id="projects" className="py-20 relative z-10">
        <div className="container mx-auto px-6">
          
          <div className="text-center max-w-3xl mx-auto mb-16">
            <div className="inline-block px-3 py-1 bg-purple-900/20 border border-purple-500/30 rounded-full text-purple-300 text-xs uppercase tracking-wider font-mono mb-4">Конкретные результаты</div>
            <h2 className="text-3xl sm:text-5xl font-outfit font-black tracking-tight text-white leading-tight">
              Какие проекты вы создадите за время курса
            </h2>
            <p className="text-[#94A3B8] text-base sm:text-lg mt-4">
              Мы обучаем не абстрактной сухой теории. Вы научитесь собирать и упаковывать реально ценные, жизнеспособные проекты, готовые к продаже на рынке.
            </p>
          </div>

          {/* Grid list 3x3 of real products inside modules */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-7xl mx-auto">
            {PROJECTS_DATA.map((proj) => (
              <div 
                key={proj.id}
                className="p-6 rounded-2xl bg-[#090D1E]/40 border border-white/[0.05] hover:border-purple-500/45 hover:bg-[#0D142C]/70 transition-all duration-300 shadow-lg group relative flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-[10px] font-mono font-bold bg-white/5 text-slate-400 px-2 py-1 rounded border border-white/10 uppercase tracking-wider">{proj.badge}</span>
                    <span className="text-[11px] font-mono text-purple-300">Готовый продукт ★</span>
                  </div>

                  <h3 className="text-lg font-outfit font-extrabold text-[#F8FAFC] group-hover:text-cyan-400 transition-colors mb-2">
                    {proj.title}
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed mb-4">
                    {proj.description}
                  </p>
                </div>

                <div className="space-y-2 pt-4 border-t border-white/5 mt-4">
                  <div className="text-xs">
                    <span className="text-cyan-400 font-mono inline-block block font-bold text-[10px] uppercase">Стек технологий:</span>
                    <span className="text-slate-400 italic block font-mono text-[11px]">{proj.tech}</span>
                  </div>
                  <div className="text-xs pt-1">
                    <span className="text-slate-400 inline-block block font-bold text-[10px] uppercase">Для кого подходит:</span>
                    <span className="text-slate-100 block">{proj.audience}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* --- SECTION: WHY VIBECODING (Почему вайбкодинг) --- */}
      <section id="features" className="py-20 bg-slate-950/20 relative z-10 border-t border-b border-white/5">
        <div className="container mx-auto px-6">
          
          <div className="text-center max-w-3xl mx-auto mb-16">
            <div className="inline-block px-3 py-1 bg-cyan-900/20 border border-cyan-500/30 rounded-full text-cyan-400 text-xs uppercase tracking-wider font-mono mb-4">Смена концепции</div>
            <h2 className="text-3xl sm:text-5xl font-outfit font-black tracking-tight text-white leading-tight">
              Почему именно <span className="text-cyan-400 font-extrabold drop-shadow-[0_0_15px_rgba(34,211,238,0.55)]">вайбкодинг</span>?
            </h2>
            <p className="text-[#94A3B8] text-base sm:text-lg mt-4">
              Забудьте о классическом долгом и мучительном изучении синтаксиса и языков. Используйте нейросети на полную мощность, чтобы создавать цифровые продукты с фантастической скоростью.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-7xl mx-auto">
            {FEATURES_DATA.map((feat) => (
              <div 
                key={feat.id}
                className="p-6 rounded-2xl bg-[#090B16] border border-white/5 hover:border-cyan-500/30 hover:bg-gradient-to-tr hover:from-[#090B16] hover:to-cyan-950/10 transition-all duration-300 group"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl bg-slate-900 flex items-center justify-center border border-white/5 text-purple-400 group-hover:scale-105 transition-transform">
                    <Zap className="w-5 h-5 text-[#22D3EE]" />
                  </div>
                  <span className="text-xs font-mono font-bold text-[#22D3EE] bg-cyan-950/50 px-2 py-1 rounded border border-[#22D3EE]/20">{feat.stats}</span>
                </div>

                <h3 className="text-lg font-outfit font-extrabold text-[#F8FAFC] mb-2">{feat.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{feat.description}</p>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* --- SECTION: HOW IT WORKS (Как проходит обучение) --- */}
      <section id="flow" className="py-20 relative z-10">
        <div className="container mx-auto px-6">
          
          <div className="text-center max-w-3xl mx-auto mb-16">
            <div className="inline-block px-3 py-1 bg-purple-900/20 border border-purple-500/30 rounded-full text-purple-300 text-xs uppercase tracking-wider font-mono mb-4 font-semibold">Ваш результат без страха</div>
            <h2 className="text-3xl sm:text-5xl font-outfit font-black tracking-tight text-white leading-tight">
              Как проходит ваше обучение на курсе
            </h2>
            <p className="text-[#94A3B8] text-base sm:text-lg mt-4">
              Вы двигаетесь по понятным шагам: смотрите урок, повторяете действия на готовых шаблонах, собираете свой веб-сервис или бота, улучшаете дизайн и внедряете в работу.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-7xl mx-auto">
            {LEARNING_STEPS.map((step) => (
              <div 
                key={step.id}
                className="p-6 rounded-2xl bg-[#080B14] border border-white/5 relative flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4 pb-4 border-b border-white/5">
                    <span className="text-4xl font-outfit font-black text-white/5 select-none">{step.number}</span>
                    <span className="text-xs font-mono text-[#22D3EE] uppercase tracking-wider">{step.action}</span>
                  </div>
                  <h3 className="text-lg font-outfit font-extrabold text-[#F8FAFC] mb-2">{step.title}</h3>
                  <p className="text-sm text-slate-400 leading-relaxed mb-4">{step.description}</p>
                </div>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* --- SECTION: SYLLABUS (Программа курса) --- */}
      <section id="curriculum" className="py-20 bg-slate-950/40 relative z-10 border-t border-b border-white/5">
        <div className="container mx-auto px-6">
          
          <div className="text-center max-w-3xl mx-auto mb-16">
            <div className="inline-block px-3 py-1 bg-cyan-900/20 border border-cyan-500/30 rounded-full text-cyan-400 text-xs uppercase tracking-wider font-mono mb-4">Учебный план</div>
            <h2 className="text-3xl sm:text-5xl font-outfit font-black tracking-tight text-white leading-tight">
              Официальная программа курса
            </h2>
            <p className="text-[#94A3B8] text-base sm:text-lg mt-4">
              Детально проработанные уроки от базовой подготовки до тонкостей монетизации и профессионального проектирования с Claude Code.
            </p>
          </div>

          <div className="max-w-4xl mx-auto mt-8 relative">
            
            {/* Nav tabs for Modules */}
            <div className="flex flex-wrap gap-2 mb-8 justify-center border-b border-white/10 pb-4">
              {CURRICULUM_DATA.map((mod) => (
                <button
                  key={mod.id}
                  onClick={() => {
                    setActiveTab(mod.id);
                    logAnalyticsEvent("program_click", { moduleSlug: mod.slug });
                  }}
                  className={`px-4 py-2.5 rounded-lg font-mono text-xs font-bold uppercase transition-all whitespace-nowrap border ${
                    activeTab === mod.id
                      ? "bg-cyan-500 text-slate-950 border-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.25)]"
                      : "bg-[#0B0F19] text-[#94A3B8] border-white/5 hover:border-white/20 hover:text-white"
                  }`}
                >
                  {mod.slug}
                </button>
              ))}
            </div>

            {/* Tab content panel */}
            <div className="p-6 sm:p-8 rounded-2xl bg-[#090E1F]/80 border border-white/10 shadow-2xl relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-purple-500/5 to-transparent pointer-events-none" />
              
              {CURRICULUM_DATA.map((mod) => {
                if (mod.id !== activeTab) return null;
                return (
                  <div key={mod.id} className="space-y-6 animate-in fade-in duration-300">
                    <div className="space-y-2">
                      <span className="text-[#22D3EE] font-mono font-bold text-xs uppercase tracking-wider bg-[#22D3EE]/10 px-3 py-1 rounded border border-[#22D3EE]/20 inline-block">{mod.slug}</span>
                      <h3 className="text-lg sm:text-2xl font-outfit font-black text-white">{mod.title}</h3>
                    </div>

                    <div className="space-y-3">
                      <p className="text-xs font-mono font-bold text-slate-300 uppercase tracking-widest">Чему вы научитесь на уроках:</p>
                      <ul className="space-y-2.5 text-[#F8FAFC]">
                        {mod.lessons.map((lesson, idx) => (
                          <li key={idx} className="flex items-start gap-3">
                            <span className="w-5 h-5 rounded-full bg-[#22D3EE]/10 border border-[#22D3EE]/20 flex items-center justify-center shrink-0 text-[#22D3EE] text-xs font-bold font-mono">
                              {idx + 1}
                            </span>
                            <span className="text-sm font-sans text-slate-200">{lesson}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-4 rounded-xl bg-cyan-950/20 border border-cyan-500/20 text-[#22D3EE] text-xs sm:text-sm">
                      <Flame className="w-4 h-4 inline-block mr-2 shrink-0 animate-bounce" />
                      <span className="font-bold">Итоговый результат модуля:</span> {mod.result}
                    </div>
                  </div>
                );
              })}
            </div>

          </div>

        </div>
      </section>

      {/* --- SECTION: INLINE ASSISTANT (ИИ-ассистент по курсу) --- */}
      <section id="assistant" className="py-20 relative z-10 px-6">
        <div className="container mx-auto max-w-4xl">
          
          <div className="text-center max-w-3xl mx-auto mb-12">
            <div className="inline-block px-3 py-1 bg-purple-900/20 border border-purple-500/30 rounded-full text-purple-300 text-xs uppercase tracking-wider font-mono mb-4 animate-pulse">Личный Консультант</div>
            <h2 className="text-3xl sm:text-5xl font-outfit font-black tracking-tight text-white leading-tight">
              Не уверены, подойдет ли вам курс? Спросите AI-ассистента
            </h2>
            <p className="text-[#94A3B8] text-base sm:text-lg mt-4">
              Он знает программу курса в мельчайших деталях и поможет разобраться, какие проекты вы сможете создать, с чего начать и какой модуль будет для вас самым полезным.
            </p>
          </div>

          {/* Interactive Chat Board panel */}
          <div className="rounded-2xl border border-purple-500/30 bg-[#07091B]/95 p-6 sm:p-8 backdrop-blur-xl shadow-2xl space-y-6">
            
            {/* Badge Indicator */}
            <div className="flex items-center justify-between border-b border-white/5 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-cyan-400 animate-pulse" />
                <span className="text-xs font-mono font-bold text-slate-300 uppercase">Вайб-Ассистент • Консультация по Программе</span>
              </div>
              <span className="text-[10px] font-mono bg-purple-950/40 text-purple-300 px-2.5 py-1 rounded border border-purple-500/30 uppercase font-bold">Gemini-2.5 ENGINE</span>
            </div>

            {/* Conversation Flow Display */}
            <div className="bg-black/40 min-h-[180px] rounded-xl border border-white/5 p-5 space-y-4">
              {!inlineAnswer && !inlineLoading ? (
                <div className="text-center py-6 text-slate-400 text-xs sm:text-sm font-sans space-y-3">
                  <Sparkles className="w-10 h-10 text-purple-400 mx-auto animate-pulse" />
                  <p>Введите ваш вопрос в строку ввода ниже или выберите одну из быстрых кнопок-подсказок!</p>
                </div>
              ) : inlineLoading ? (
                <div className="py-8 text-center space-y-2 font-mono">
                  <Loader2 className="w-8 h-8 animate-spin text-purple-400 mx-auto" />
                  <p className="text-xs text-slate-400">Вайб-Ассистент читает ПРОГРАММА.md и думает...</p>
                </div>
              ) : (
                <div className="space-y-4 text-left animate-in fade-in duration-300 font-sans">
                  
                  {/* User bubble placeholder */}
                  <div className="flex items-start gap-2 text-xs">
                    <span className="px-2 py-0.5 rounded bg-purple-950 text-purple-300 font-mono font-bold text-[10px] uppercase">Ваш вопрос:</span>
                    <span className="text-slate-300 italic">"{inlineQuery}"</span>
                  </div>

                  {/* AI Response */}
                  <div className="p-4 rounded-xl bg-purple-950/25 border border-purple-500/20">
                    <div className="flex items-center gap-2 mb-2 text-xs font-bold text-[#22D3EE] font-mono">
                      <Sparkles className="w-4 h-4 animate-spin text-cyan-400" />
                      <span>ИИ-Ассистент:</span>
                    </div>
                    <p className="text-slate-100 text-sm leading-relaxed whitespace-pre-line">{inlineAnswer}</p>
                  </div>

                  {/* Sources Grounding List if present */}
                  {inlineSources && inlineSources.length > 0 && (
                    <div className="pt-2 border-t border-white/5 space-y-1">
                      <p className="text-[10px] font-mono uppercase font-bold text-slate-400">Источники из базы знаний курса:</p>
                      <div className="flex flex-wrap gap-2 text-xs">
                        {inlineSources.map((src, i) => (
                          <span key={i} className="px-2.5 py-1 rounded bg-slate-900 border border-[#22D3EE]/20 text-cyan-400 font-mono text-[10px]">
                            📖 {src.title}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Booking Trigger inside Chat response */}
                  <div className="pt-2 flex justify-end">
                    <button 
                      onClick={handleBookCourse}
                      className="text-xs font-bold text-[#22D3EE] hover:underline flex items-center gap-1"
                    >
                      ✓ Быстрое бронирование места <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                </div>
              )}
            </div>

            {/* Quick clicks chips */}
            <div className="space-y-2">
              <p className="text-xs font-mono font-bold text-slate-400 uppercase">Популярные вопросы для быстрого клика:</p>
              <div className="flex flex-wrap gap-2 text-xs">
                {[
                  "Подойдет ли курс новичку?",
                  "Какие проекты я соберу?",
                  "Что такое Lovable AI?",
                  "Будет ли Telegram-бот?",
                  "Чем курс поможет предпринимателю?",
                  "Можно ли монетизировать навык?"
                ].map((txt, i) => (
                  <button
                    key={i}
                    onClick={() => handleAskInlineQuery(txt)}
                    className="px-3.5 py-2 bg-purple-900/10 hover:bg-purple-900/20 border border-purple-500/20 hover:border-purple-500/50 rounded-full text-slate-300 hover:text-white transition-all text-left"
                  >
                    ✦ {txt}
                  </button>
                ))}
              </div>
            </div>

            {/* Input row */}
            <div className="flex items-center gap-2 pt-2">
              <input
                type="text"
                value={inlineQuery}
                onChange={(e) => setInlineQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") handleAskInlineQuery(); }}
                placeholder="Напишите любой вопрос, например: 'какие инструменты изучим в модуле 1?'"
                className="flex-1 bg-black/60 border border-white/10 p-4 rounded-xl focus:border-purple-500 focus:outline-none font-sans text-sm text-[#F8FAFC]"
              />
              <button
                onClick={() => handleAskInlineQuery()}
                disabled={inlineLoading}
                className="p-4 bg-purple-600 hover:bg-purple-500 hover:scale-105 active:scale-95 transition-all text-white rounded-xl shadow-[0_0_15px_rgba(168,85,247,0.3)] cursor-pointer"
              >
                {inlineLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
              </button>
            </div>

          </div>

        </div>
      </section>

      {/* --- TRUST BLOCKS: Без чего можно стартовать & Результаты --- */}
      <section className="py-20 relative z-10 bg-[#040817] border-t border-b border-white/5">
        <div className="container mx-auto px-6 max-w-6xl">
          
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-5xl font-outfit font-black tracking-tight text-white leading-tight">
              Без чего можно спокойно стартовать
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            
            {/* Не нужно */}
            <div className="p-6 sm:p-8 rounded-2xl bg-rose-950/10 border border-rose-500/20 space-y-4">
              <h3 className="text-xl font-outfit font-extrabold text-rose-300 flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-rose-500/20 flex items-center justify-center shrink-0">✕</span>
                Вам НЕ нужно:
              </h3>
              <ul className="space-y-3 text-slate-300 font-sans">
                <li className="flex items-start gap-2.5">
                  <span className="text-rose-400 font-bold shrink-0">—</span>
                  Знать JavaScript, React или Node на профессиональном уровне
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-rose-400 font-bold shrink-0">—</span>
                  Иметь опыт работы программистом или технический бэкграунд
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-rose-400 font-bold shrink-0">—</span>
                  Разбираться в сложной математике и серверной бэкенд-инфраструктуре
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-rose-400 font-bold shrink-0">—</span>
                  Тратить долгие годы на подготовку перед написанием первого сайта
                </li>
              </ul>
            </div>

            {/* Нужно */}
            <div className="p-6 sm:p-8 rounded-2xl bg-emerald-950/10 border border-emerald-500/20 space-y-4">
              <h3 className="text-xl font-outfit font-extrabold text-emerald-300 flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center shrink-0">✓</span>
                От вас ТРЕБУЕТСЯ:
              </h3>
              <ul className="space-y-3 text-slate-200 font-sans">
                <li className="flex items-start gap-2.5">
                  <span className="text-emerald-400 font-bold shrink-0">✔</span>
                  Искреннее желание создавать полезные цифровые веб-проекты
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-emerald-400 font-bold shrink-0">✔</span>
                  Готовность регулярно повторять практические шаги уроков
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-emerald-400 font-bold shrink-0">✔</span>
                  Базовая компьютерная грамотность (уметь пользоваться браузером)
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-emerald-400 font-bold shrink-0">✔</span>
                  Высокий интерес к современным ИИ-инструментам
                </li>
              </ul>
            </div>

          </div>

          {/* Результаты после курса */}
          <div className="mt-16 text-center space-y-4">
            <h3 className="text-2xl sm:text-3xl font-outfit font-extrabold text-[#F8FAFC]">Что вы унесете с собой в портфолио:</h3>
            <div className="grid grid-cols-2 md:grid-cols-6 gap-4 pt-4">
              {[
                { label: "Опубликованный сайт", tech: "Модуль 1" },
                { label: "Собственный ИИ-чат", tech: "Модуль 2" },
                { label: "CRM для бизнеса", tech: "Модуль 3" },
                { label: "AI Telegram-бот", tech: "Модуль 4" },
                { label: "Авто-воронка продаж", tech: "Модуль 5" },
                { label: "Сложный веб-сервис", tech: "Модуль 6" }
              ].map((res, i) => (
                <div key={i} className="p-4 bg-white/[0.02] border border-white/5 rounded-xl flex flex-col justify-between">
                  <CheckCircle className="w-5 h-5 text-cyan-400 mb-2 mx-auto" />
                  <p className="text-xs text-white font-bold leading-tight">{res.label}</p>
                  <p className="text-[9px] text-[#22D3EE] font-mono mt-2">{res.tech}</p>
                </div>
              ))}
            </div>
          </div>

        </div>
      </section>

      {/* --- MONETIZATION & FORMAT SECTION --- */}
      <section className="py-20 relative z-10 px-6">
        <div className="container mx-auto max-w-5xl">
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            
            <div className="space-y-6">
              <span className="font-mono text-xs uppercase tracking-widest text-[#22D3EE] bg-cyan-950/50 px-3 py-1 rounded border border-[#22D3EE]/30 inline-block">Окупаемость обучения</span>
              <h2 className="text-3xl sm:text-4xl font-outfit font-black tracking-tight text-white leading-tight">
                Как вы сможете монетизировать навыки?
              </h2>
              <p className="text-slate-300 leading-relaxed text-sm sm:text-base">
                Модуль 5 курса полностью посвящен заработку. Любой бизнес готов платить за скорость запуска и интеграции. Мы поможем упаковать знания в полноценную востребованную услугу:
              </p>
              
              <div className="space-y-4 font-sans">
                <div className="flex gap-3">
                  <div className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-xs shrink-0">✓</div>
                  <div>
                    <span className="font-bold text-slate-100 block text-sm">Фриланс (быстро и дорого):</span>
                    <span className="text-xs text-slate-400">Создавайте продающие лендинги и настраивайте ИИ-чат-ботов под заказ с чеком в 3-4 раза выше рынка за счет сумасшедшей скорости сборки.</span>
                  </div>
                </div>
                <div className="flex gap-3">
                  <div className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-xs shrink-0">✓</div>
                  <div>
                    <span className="font-bold text-slate-100 block text-sm">Упаковка собственного продукта (SaaS):</span>
                    <span className="text-xs text-slate-400">Запустите онлайн-сервис по подписке с ИИ-мозгом под узкие ниши клиентов и получайте пассивный доход.</span>
                  </div>
                </div>
                <div className="flex gap-3">
                  <div className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-xs shrink-0">✓</div>
                  <div>
                    <span className="font-bold text-slate-100 block text-sm">Экономия на разработчиках в бизнесе:</span>
                    <span className="text-xs text-slate-400">Любые доработки сайта, интеграции CRM, рассылки, формы — делайте сами за пару часов вместо ожидания студий.</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Visual formatting board cards (right) */}
            <div className="p-6 rounded-2xl bg-gradient-to-br from-[#1E293B]/20 to-[#0F172A]/40 border border-white/5 relative shadow-xl">
              <div className="space-y-4">
                <h3 className="text-lg font-outfit font-bold text-[#F8FAFC]">Особенности формата обучения:</h3>
                
                <div className="bg-slate-950/60 p-4 rounded-xl space-y-3 border border-white/5">
                  <div className="flex justify-between text-xs font-mono text-slate-400 border-b border-white/5 pb-2">
                    <span>ХАРАКТЕРИСТИКА</span>
                    <span>УСЛОВИЕ</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">Формат уроков:</span>
                    <span className="font-bold text-white">Удобные скринкасты до 15 мин</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">Обратная связь:</span>
                    <span className="font-bold text-purple-400">Пожизненный Вайб-Ассистент</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">Уровень сложности:</span>
                    <span className="font-bold text-emerald-400">Старт без опыта и кодинга</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">Доступ к платформе:</span>
                    <span className="font-bold text-[#22D3EE]">Навсегда со всеми апдейтами</span>
                  </div>
                </div>

                <div className="p-4 bg-purple-950/20 border border-purple-500/20 rounded-xl text-center">
                  <p className="text-xs text-[#E9D5FF] leading-relaxed">
                    🌟 <span className="font-bold">Бонус к обучению:</span> полный пакет готовых инструкций и проверенных промптов для Claude, Gemini и Lovable AI.
                  </p>
                </div>
              </div>
            </div>

          </div>

        </div>
      </section>

      {/* --- FAQ SECTION --- */}
      <section id="faq" className="py-20 bg-slate-950/40 relative z-10 border-t border-b border-white/5">
        <div className="container mx-auto px-6 max-w-4xl">
          
          <div className="text-center mb-16">
            <div className="inline-block px-3 py-1 bg-cyan-900/20 border border-cyan-500/30 rounded-full text-cyan-400 text-xs uppercase tracking-wider font-mono mb-4">Часто задаваемые вопросы</div>
            <h2 className="text-3xl sm:text-5xl font-outfit font-black tracking-tight text-white leading-tight">
              Остались вопросы? Ответы здесь
            </h2>
            <p className="text-slate-400 text-sm sm:text-base mt-2">
              Если вашего вопроса нет в списке — задайте его прямо сейчас Вайб-Ассистенту, он поможет разобраться!
            </p>
          </div>

          <div className="space-y-4">
            {FAQ_DATA.map((faq) => {
              const isExpanded = expandedFaq === faq.id;
              return (
                <div 
                  key={faq.id}
                  className="rounded-2xl border border-white/5 bg-[#090D1C]/80 overflow-hidden transition-all duration-300 shadow-md"
                >
                  <button
                    onClick={() => {
                      setExpandedFaq(isExpanded ? null : faq.id);
                      logAnalyticsEvent("faq_open", { faqId: faq.id });
                    }}
                    className="w-full text-left p-6 flex items-center justify-between gap-4 font-outfit font-bold text-[#F8FAFC] hover:text-[#22D3EE] transition-colors focus:outline-none"
                  >
                    <span className="text-base sm:text-lg leading-snug">{faq.question}</span>
                    <ChevronDown className={`w-5 h-5 text-slate-400 shrink-0 transition-transform duration-300 ${isExpanded ? "rotate-180 text-cyan-400" : ""}`} />
                  </button>

                  <div className={`transition-all duration-300 ${
                    isExpanded ? "max-h-[300px] border-t border-white/5 p-6 bg-slate-900/20" : "max-h-0 overflow-hidden"
                  }`}>
                    <p className="text-sm text-slate-300 leading-relaxed font-sans">{faq.answer}</p>
                  </div>
                </div>
              );
            })}
          </div>

        </div>
      </section>

      {/* --- FINAL CTA SECTION (Exact match to requested image wireframe & mockup) --- */}
      <section className="py-20 relative z-10 px-6">
        
        {/* Ribbon bar widget precisely from design mockup */}
        <div className="flex justify-center mb-16">
          <button 
             onClick={handleBookCourse}
             className="relative inline-flex items-center justify-center px-8 py-4 bg-gradient-to-r from-cyan-400 to-blue-600 text-white font-black rounded-2xl shadow-[0_0_25px_rgba(34,211,238,0.3)] hover:shadow-[0_0_35px_rgba(34,211,238,0.5)] hover:-translate-y-1 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:ring-offset-2 focus:ring-offset-[#0B0F19] text-base cursor-pointer"
          >
            Забронировать место
          </button>
        </div>

        {/* Central visual box matched with the target image layout */}
        <div className="container mx-auto max-w-4xl">
          <div className="relative rounded-[32px] p-[1.5px] bg-gradient-to-b from-slate-600/40 to-transparent overflow-hidden shadow-2xl">
            
            {/* Ambient turquoise light inside card */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[350px] h-[350px] bg-cyan-500/15 blur-[90px] rounded-full pointer-events-none" />
            
            {/* Card contents */}
            <div className="bg-gradient-to-b from-[#0c101e] to-[#04060d] rounded-[31px] p-10 md:p-20 flex flex-col items-center text-center relative z-10">
              
              {/* Rocket headpiece icon matched with picture */}
              <div className="mb-6 p-4 rounded-full bg-cyan-500/10 border border-cyan-500/20 animate-pulse">
                <Rocket className="w-10 h-10 text-cyan-400 stroke-[1.5]" />
              </div>

              {/* Massive Title Precisely customed */}
              <h2 className="text-3xl sm:text-5xl font-outfit font-black text-white mb-6 leading-tight tracking-tight">
                Готовы изменить свой вайб в<br className="hidden sm:block" /> разработке?
              </h2>

              {/* Sub text exactly */}
              <p className="text-slate-400 text-base sm:text-xl mb-12 max-w-2xl font-sans">
                Твой первый AI-проект начнется уже на первой неделе обучения.
              </p>

              {/* Prominent main white registration CTA button */}
              <button
                onClick={handleBookCourse}
                className="px-12 py-4 bg-white hover:bg-slate-100 text-slate-950 font-extrabold rounded-2xl text-base hover:scale-105 active:scale-95 transition-all duration-300 shadow-[0_10px_25px_rgba(255,255,255,0.05)] focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-[#0c101e]"
              >
                {userBooked ? "Вы уже забронировали" : "Записаться на поток"}
              </button>

              {/* Micro guarantee badge */}
              {userBooked && (
                <div className="mt-4 text-xs font-mono text-emerald-400 bg-emerald-900/10 px-3 py-1 rounded border border-emerald-500/30">
                  ✓ Вы успешно внесены в предварительный список!
                </div>
              )}

            </div>

          </div>
        </div>

      </section>

      {/* --- FOOTER (Precisely mapped visually & copy terms) --- */}
      <footer className="py-12 border-t border-white/[0.05] relative z-10 bg-[#04050a]">
        <div className="container mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-8 max-w-7xl">
          
          <div className="flex flex-col items-center md:items-start text-center md:text-left space-y-2">
            <div className="flex items-center gap-2.5">
               <BrainCircuit className="w-6 h-6 text-cyan-400" />
               <span className="text-xl font-outfit font-black text-white tracking-wide">Вайбкодинг</span>
            </div>
            <p className="text-slate-400 text-sm max-w-xs leading-relaxed font-sans">
              Обучаем создавать будущее с помощью технологий, которые уже здесь.
            </p>
          </div>
          
          <div className="flex flex-col items-center md:items-end gap-6">
            <div className="flex items-center gap-3">
              {[
                { id: 'tg', icon: <Send className="w-5 h-5" />, label: "Telegram", link: "https://t.me/" },
                { id: 'yt', icon: <Youtube className="w-5 h-5" />, label: "YouTube", link: "https://youtube.com/" },
                { id: 'gh', icon: <Github className="w-5 h-5" />, label: "GitHub", link: "https://github.com/" }
              ].map(social => (
                <a 
                  key={social.id} 
                  href={social.link} 
                  target="_blank"
                  rel="noreferrer"
                  aria-label={social.label}
                  className="w-10 h-10 rounded-xl bg-slate-900/60 hover:text-white text-slate-400 border border-slate-800 flex items-center justify-center hover:bg-slate-800 hover:border-slate-700 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-[#22D3EE] focus:ring-offset-2 focus:ring-offset-[#020617]"
                >
                  {social.icon}
                </a>
              ))}
            </div>
            
            <div className="text-slate-500 text-xs sm:text-sm font-sans font-medium">
              © {new Date().getFullYear()} Вайбкодинг. Все права защищены.
            </div>
          </div>

        </div>
      </footer>

      {/* --- MOBILE STICKY BOTTOM ACTION BAR (HEIGHT 64-72px, appears after scrolling HERO) --- */}
      {stickyCtaVisible && (
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-[#07091B]/95 backdrop-blur-md border-t border-white/5 py-3 px-4 flex sm:hidden items-center justify-between gap-3 shadow-[0_-5px_20px_rgba(0,0,0,0.5)] animate-in slide-in-from-bottom duration-300">
          <button
            onClick={() => {
              scrollToSectionId("assistant");
              logAnalyticsEvent("assistant_open", { trigger: "mobile_sticky_chat" });
            }}
            className="flex-1 py-3 px-4 bg-purple-900/30 hover:bg-purple-900/40 border border-purple-500/30 text-purple-300 font-bold rounded-xl text-xs text-center inline-flex items-center justify-center gap-1.5 focus:outline-none"
          >
            <Sparkles className="w-3.5 h-3.5" /> Спросить ИИ
          </button>
          
          <button
            onClick={handleBookCourse}
            className="flex-1 py-3 px-4 bg-gradient-to-r from-cyan-400 to-blue-600 text-slate-950 font-black rounded-xl text-xs text-center shadow-[0_0_15px_rgba(34,211,238,0.2)] focus:outline-none"
          >
            Забронировать
          </button>
        </div>
      )}

      {/* --- FLOATING CHATBOT WIDGET (Вайб-Ассистент) --- */}
      <div className="fixed bottom-6 right-6 z-50 font-sans hidden sm:block">
        {!chatOpen ? (
          <button
            onClick={() => {
              setChatOpen(true);
              logAnalyticsEvent("assistant_open", { trigger: "floating_widget" });
            }}
            className="group relative flex items-center justify-center gap-3 px-5 py-4 bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-600 text-white rounded-full shadow-[0_8px_30px_rgba(34,211,238,0.35)] hover:shadow-[0_12px_40px_rgba(34,211,238,0.5)] transition-all duration-300 hover:scale-105 cursor-pointer focus:outline-none"
          >
            <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-cyan-400 border-2 border-[#020617] animate-ping" />
            <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-cyan-400 border-2 border-[#020617]" />
            
            <Sparkles className="w-5 h-5 text-white animate-pulse" />
            <span className="text-sm font-bold antialiased">Спросить AI</span>
          </button>
        ) : (
          <div className="w-[420px] h-[600px] bg-[#07091B] rounded-2xl border border-purple-500/30 shadow-[0_15px_50px_rgba(0,0,0,0.8)] flex flex-col justify-between overflow-hidden animate-in zoom-in-95 duration-200">
            
            {/* Header chat banner */}
            <div className="px-4 py-3 bg-gradient-to-r from-purple-900/60 to-cyan-900/40 border-b border-white/5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-400 to-purple-500 flex items-center justify-center shrink-0">
                  <BrainCircuit className="w-4.5 h-4.5 text-white" />
                </div>
                <div>
                  <h4 className="text-sm font-outfit font-black text-white leading-tight">Вайб-Ассистент</h4>
                  <p className="text-[10px] text-cyan-400 font-medium">Отвечает по программе курса в реальном времени</p>
                </div>
              </div>
              
              <button 
                onClick={() => setChatOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-full hover:bg-white/10 transition-all focus:outline-none"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Chat message flow history widget */}
            <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-[#04060e] scrollbar-thin scrollbar-thumb-white/5">
              {chatHistory.map((msg, index) => (
                <div 
                  key={index} 
                  className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"} animate-in fade-in duration-200`}
                >
                  <div className={`p-3.5 rounded-2xl max-w-[85%] text-sm ${
                    msg.role === "user" 
                      ? "bg-purple-600 text-white rounded-tr-none" 
                      : "bg-white/[0.04] border border-white/5 text-slate-100 rounded-tl-none"
                  }`}>
                    {msg.role === "assistant" && (
                      <div className="flex items-center gap-1.5 text-[10px] uppercase font-mono tracking-widest text-[#22D3EE] mb-1 font-bold">
                        <Sparkles className="w-3 h-3 text-cyan-400" />
                        <span>AI помощник:</span>
                      </div>
                    )}
                    <span className="whitespace-pre-line leading-relaxed">{msg.content}</span>
                  </div>

                  {/* Sources Grounding List */}
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-1.5 max-w-[85%] pl-2">
                      <span className="text-[9px] font-mono text-slate-500 self-center uppercase font-bold">Справка:</span>
                      {msg.sources.map((src, i) => (
                        <span key={i} className="px-2 py-0.5 rounded bg-slate-900 border border-cyan-500/25 text-cyan-400 text-[10px] font-mono">
                          📘 {src.title}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              {chatLoading && (
                <div className="flex items-start">
                  <div className="p-3 bg-white/[0.03] border border-white/5 rounded-2xl text-slate-400 text-xs font-mono inline-flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-purple-400" />
                    <span>ИИ ищет информацию по программе курса...</span>
                  </div>
                </div>
              )}

              <div ref={chatBottomRef} />
            </div>

            {/* Micro Quick help pointers */}
            <div className="px-4 py-2 border-t border-b border-white/5 bg-slate-950/80 flex flex-wrap gap-1.5 text-[11px]">
              <span className="text-slate-400 font-mono font-bold self-center mr-1">Кликните:</span>
              {[
                "Что изучим на Lovable?",
                "Как устроен Модуль 5?",
                "Нужен ли опыт программирования?"
              ].map((faq, i) => (
                <button
                  key={i}
                  onClick={() => handleAskWidgetMessage(faq)}
                  className="px-2 py-1 bg-white/[0.03] hover:bg-white/[0.1] rounded border border-white/5 text-[#CBD5E1] transition-all text-left text-[10px]"
                >
                  ✦ {faq}
                </button>
              ))}
            </div>

            {/* Message input footer area */}
            <div className="p-3 bg-[#07091B] border-t border-white/5 flex items-center gap-2">
              <input
                type="text"
                value={chatMessage}
                onChange={(e) => setChatMessage(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") handleAskWidgetMessage(); }}
                placeholder="Задайте вопрос по программе курса..."
                className="flex-1 bg-black/50 border border-white/10 px-4 py-3 rounded-xl focus:border-purple-500 focus:outline-none text-sm text-white"
              />
              <button
                onClick={() => handleAskWidgetMessage()}
                className="p-3 bg-purple-600 hover:bg-purple-500 text-white rounded-xl shadow-[0_0_15px_rgba(168,85,247,0.3)] transition-all flex items-center justify-center cursor-pointer focus:outline-none"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>

          </div>
        )}
      </div>

      {/* --- RE-USABLE BOOKING MODAL --- */}
      {bookingModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#020617]/80 backdrop-blur-sm flex items-center justify-center p-6 animate-in fade-in duration-300">
          <div className="w-full max-w-md bg-[#090E1F] rounded-3xl border border-white/10 p-6 sm:p-8 text-center relative shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="absolute top-0 left-0 w-32 h-32 bg-gradient-to-br from-cyan-400/5 to-transparent pointer-events-none" />
            <div className="absolute bottom-0 right-0 w-32 h-32 bg-gradient-to-tl from-purple-500/5 to-transparent pointer-events-none" />

            <button
              onClick={() => {
                setBookingModalOpen(false);
                setBookingStatus("idle");
              }}
              className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-full hover:bg-white/5 transition-all focus:outline-none"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Scenario 1: User needs to Sign In first */}
            {!user ? (
              <div className="space-y-6">
                <div className="w-16 h-16 rounded-full bg-purple-500/15 flex items-center justify-center mx-auto text-purple-400 border border-purple-500/30">
                  <UserCheck className="w-8 h-8" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl sm:text-2xl font-outfit font-black text-white">Авторизация в системе</h3>
                  <p className="text-sm text-slate-300 font-sans">
                    Для мгновенного и бесплатного бронирования места и сохранения прогресса на курсе войдите через аккаунт Google.
                  </p>
                </div>
                
                <button
                  onClick={handleModalSignInAndBook}
                  className="w-full py-4 bg-purple-600 hover:bg-purple-500 hover:scale-[1.02] active:scale-95 text-white font-bold rounded-xl transition-all shadow-[0_0_20px_rgba(168,85,247,0.4)] flex items-center justify-center gap-3 cursor-pointer"
                >
                  <Sparkles className="w-5 h-5" /> Войти в 1 клик
                </button>
                <p className="text-[10px] text-slate-500 font-mono">
                  Мы надежно сохраняем ваши данные. Никакого спама.
                </p>
              </div>
            ) : bookingStatus === "booking" ? (
              <div className="py-8 space-y-4">
                <Loader2 className="w-10 h-10 animate-spin text-cyan-400 mx-auto" />
                <h3 className="text-lg font-outfit text-white">Сохраняем заявку в базу данных...</h3>
              </div>
            ) : (
              // Scenario 2: Successful sign up booking
              <div className="space-y-6">
                <div className="w-16 h-16 rounded-full bg-emerald-500/15 flex items-center justify-center mx-auto text-emerald-400 border border-emerald-500/30">
                  <CheckCircle className="w-8 h-8" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl sm:text-2xl font-outfit font-black text-white">Вы успешно записаны!</h3>
                  <p className="text-sm text-slate-300 font-sans">
                    Место в предварительном списке участников забронировано за студентом:
                  </p>
                  <div className="bg-white/5 p-3 rounded-xl border border-white/5 text-slate-200 text-xs font-mono font-bold max-w-full truncate">
                    {user.email}
                  </div>
                  <p className="text-xs text-slate-400 font-sans pt-2">
                    Наш ИИ-менеджер вышлет вам инструкции на указанную почту перед началом потока.
                  </p>
                </div>

                <button
                  onClick={() => {
                    setBookingModalOpen(false);
                    setBookingStatus("idle");
                  }}
                  className="w-full py-3 bg-white text-slate-950 hover:bg-slate-100 font-extrabold rounded-xl transition-all"
                >
                  Отлично, спасибо!
                </button>
              </div>
            )}

          </div>
        </div>
      )}

    </div>
  );
}
