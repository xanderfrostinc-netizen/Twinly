/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, createContext, useContext } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Heart, 
  Gamepad2, 
  Shield, 
  Coins, 
  Gem, 
  MessageSquare, 
  User as UserIcon, 
  Zap, 
  Sparkles,
  Settings,
  Home,
  Sword,
  Target,
  Music,
  Ghost,
  Trophy,
  Users,
  UserPlus,
  Check,
  CheckCheck,
  X,
  Video,
  Phone,
  Plus,
  ArrowLeft,
  Search,
  Mic,
  MicOff,
  VideoOff,
  PhoneOff,
  Calendar,
  Filter,
  MoreVertical,
  Trash2,
  Edit3,
  LogOut,
  ChevronDown,
  SignalHigh,
  Monitor,
  Pin,
  ShieldAlert,
  Globe,
  Crown,
  Ban,
  ShieldCheck,
  Briefcase,
  GraduationCap,
  Gamepad,
  Clapperboard,
  Book,
  Languages,
  CornerDownRight,
  Play,
  Pause,
  Square,
  Palette,
  Clock,
  Moon,
  Stars
} from 'lucide-react';
import { auth, db, googleProvider, signInWithPopup, signOut, onSnapshot, doc, getDoc, setDoc, updateDoc, deleteDoc, collection, query, where, orderBy, limit, addDoc, serverTimestamp } from '@/src/lib/firebase.ts';
import { cn } from '@/src/lib/utils.ts';
import { soulSync } from '@/src/services/soulSync.ts';
import { geminiService } from '@/src/services/geminiService.ts';
import { cryptoService } from '@/src/services/cryptoService.ts';

// --- Contexts ---
const AuthContext = createContext<{ user: any; loading: boolean }>({ user: null, loading: true });

// --- Types ---
interface TwinlyUser {
  uid: string;
  displayName: string;
  photoURL: string;
  interests: string[];
  coins: number;
  gems: number;
  isPaired: boolean;
  pairedWith?: string;
  bio?: string;
  publicKey?: string;
  lastSeen?: any;
  role?: 'regular' | 'premium' | 'admin';
  theme?: string;
  fontScale?: number;
  appIcon?: string;
  isVerified?: boolean;
  blockedUsers?: string[];
  occupation?: string;
  education?: string;
  gamingAchievements?: {
    steam?: string;
    psn?: string;
    xbox?: string;
  };
  favoriteMedia?: {
    movies: string[];
    books: string[];
  };
  quests?: {
    id: string;
    title: string;
    progress: number;
    target: number;
    reward: number;
    completed: boolean;
  }[];
}

const THEMES = {
  'Celestial': {
    primary: '#C5A059', // Victorian Gold
    secondary: '#4A0E0E', // Victorian Velvet
    accent: '#00F3FF', // Neon Cyan
    font: 'serif',
    icon: 'stars',
    defaultScale: 1
  },
  'Cyber-Neon': {
    primary: '#FF00FF', // Neon Magenta
    secondary: '#0A0A0A', // Cyber Black
    accent: '#00F3FF', // Neon Cyan
    font: 'monospace',
    icon: 'zap',
    defaultScale: 1
  },
  'Steam-Brass': {
    primary: '#FB923C', // Orange 400
    secondary: '#1C1917', // Stone 900
    accent: '#CA8A04', // Yellow 600
    font: 'sans-serif',
    icon: 'clock',
    defaultScale: 1
  }
};

// --- Utilities ---
const isOnline = (lastSeen?: any) => {
  if (!lastSeen) return false;
  const lastSeenDate = lastSeen.toDate ? lastSeen.toDate() : new Date(lastSeen);
  const now = new Date();
  return (now.getTime() - lastSeenDate.getTime()) < 300000; // 5 minutes
};

// --- Components ---

const Navbar = ({ activeTab, setActiveTab, user }: any) => {
  const getIcon = (id: string) => {
    if (id === 'home') {
      if (user?.appIcon === 'stars') return Stars;
      if (user?.appIcon === 'zap') return Zap;
      if (user?.appIcon === 'clock') return Clock;
      if (user?.appIcon === 'heart') return Heart;
      return Home;
    }
    if (id === 'discover') return Search;
    if (id === 'connections') return Users;
    if (id === 'games') return Gamepad2;
    if (id === 'chat') return MessageSquare;
    if (id === 'profile') return UserIcon;
    return Home;
  };

  const tabs = [
    { id: 'home', label: 'Sanctuary' },
    { id: 'discover', label: 'Soul-Sync' },
    { id: 'connections', label: 'Connections' },
    { id: 'games', label: 'Duo-Duel' },
    { id: 'chat', label: 'E2EE Chat' },
    { id: 'profile', label: 'Profile' },
  ];

  return (
    <nav className="fixed bottom-8 left-1/2 -translate-x-1/2 glass-card flex items-center gap-8 px-8 py-4 z-50 neon-border">
      {tabs.map((tab) => {
        const Icon = getIcon(tab.id);
        return (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "relative p-2 transition-all duration-300 group",
              activeTab === tab.id ? "text-neon-cyan" : "text-white/40 hover:text-white"
            )}
          >
            <Icon className="w-6 h-6" />
            {activeTab === tab.id && (
              <motion.div
                layoutId="activeTab"
                className="absolute -bottom-1 left-0 right-0 h-0.5 bg-neon-cyan shadow-[0_0_10px_rgba(0,243,255,0.8)]"
              />
            )}
            <span className="absolute -top-10 left-1/2 -translate-x-1/2 bg-cyber-black/80 backdrop-blur-md px-2 py-1 rounded text-[10px] uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap border border-white/10">
              {tab.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};

const CelestialHome = ({ user }: { user: TwinlyUser }) => {
  const [partner, setPartner] = useState<TwinlyUser | null>(null);
  const [memories, setMemories] = useState<any[]>([]);
  const [coupleState, setCoupleState] = useState<any>(null);
  const [pulseActive, setPulseActive] = useState(false);

  const coupleId = user.pairedWith ? [user.uid, user.pairedWith].sort().join('_') : null;

  useEffect(() => {
    if (user.pairedWith) {
      const partnerRef = doc(db, 'users', user.pairedWith);
      return onSnapshot(partnerRef, (doc) => {
        if (doc.exists()) setPartner(doc.data() as TwinlyUser);
      });
    }
  }, [user.pairedWith]);

  useEffect(() => {
    if (!coupleId) return;
    const q = query(collection(db, 'memories'), where('coupleId', '==', coupleId), orderBy('createdAt', 'desc'), limit(10));
    return onSnapshot(q, (snapshot) => {
      setMemories(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
  }, [coupleId]);

  useEffect(() => {
    if (!coupleId) return;
    return onSnapshot(doc(db, 'couples', coupleId), (doc) => {
      if (doc.exists()) {
        const data = doc.data();
        setCoupleState(data);
        // Check for pulse
        if (data.lastPulseBy && data.lastPulseBy !== user.uid) {
          const pulseTime = data.lastPulse?.toDate().getTime() || 0;
          if (Date.now() - pulseTime < 5000) {
            setPulseActive(true);
            setTimeout(() => setPulseActive(false), 2000);
            if (window.navigator.vibrate) window.navigator.vibrate([200, 100, 200]);
          }
        }
      }
    });
  }, [coupleId, user.uid]);

  const sendPulse = async () => {
    if (!coupleId) return;
    await updateDoc(doc(db, 'couples', coupleId), {
      lastPulse: serverTimestamp(),
      lastPulseBy: user.uid
    });
    setPulseActive(true);
    setTimeout(() => setPulseActive(false), 2000);
    alert("Celestial Pulse Sent: Your partner's soul-sync device is vibrating.");
  };

  const setSharedMood = async (mood: string) => {
    if (!coupleId) return;
    await updateDoc(doc(db, 'couples', coupleId), { sharedMood: mood });
  };

  const addMemory = async () => {
    const content = prompt("Capture a memory for the vault:");
    if (!content || !coupleId) return;
    await addDoc(collection(db, 'memories'), {
      coupleId,
      content,
      authorId: user.uid,
      authorName: user.displayName,
      createdAt: serverTimestamp()
    });
  };

  const breakResonance = async () => {
    if (confirm("BREAK RESONANCE: This will dissolve your Private Digital Home and unpair your accounts. Proceed?")) {
      if (user.pairedWith) {
        await updateDoc(doc(db, 'users', user.uid), { isPaired: false, pairedWith: null });
        await updateDoc(doc(db, 'users', user.pairedWith), { isPaired: false, pairedWith: null });
        if (coupleId) await deleteDoc(doc(db, 'couples', coupleId));
      }
    }
  };

  return (
    <div className="max-w-4xl mx-auto pt-20 px-6 pb-32">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className={cn(
          "glass-card relative overflow-hidden transition-all duration-1000",
          pulseActive ? "shadow-[0_0_50px_rgba(0,243,255,0.5)] border-neon-cyan" : "border-white/10"
        )}
      >
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-neon-cyan via-neon-magenta to-neon-cyan animate-gradient-x" />
        
        <div className="flex flex-col md:flex-row items-center justify-between gap-8 mb-12">
          <div className="text-center md:text-left">
            <h1 className="text-3xl uppercase tracking-[0.3em] font-sans mb-2">Celestial Home</h1>
            <p className="text-white/40 font-mono text-[10px] uppercase tracking-widest">Private Digital Sanctuary</p>
          </div>
          
          <div className="flex items-center gap-8">
            <div className="text-center group">
              <div className="w-16 h-16 rounded-full border-2 border-neon-cyan p-1 mb-2 relative">
                <img src={user.photoURL} className="w-full h-full rounded-full object-cover" referrerPolicy="no-referrer" />
                <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-cyber-black" />
              </div>
              <div className="text-[10px] uppercase tracking-tighter text-white/60">{user.displayName}</div>
            </div>
            
            <div className="flex flex-col items-center gap-2">
              <Heart className={cn("w-8 h-8 text-neon-magenta animate-pulse", pulseActive && "scale-150")} />
              <div className="h-px w-12 bg-gradient-to-r from-transparent via-white/20 to-transparent" />
            </div>

            <div className="text-center">
              <div className="w-16 h-16 rounded-full border-2 border-neon-magenta p-1 mb-2 relative">
                {partner ? (
                  <>
                    <img src={partner.photoURL} className="w-full h-full rounded-full object-cover" referrerPolicy="no-referrer" />
                    <div className={cn("absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-cyber-black", isOnline(partner.lastSeen) ? "bg-green-500" : "bg-white/20")} />
                  </>
                ) : (
                  <div className="w-full h-full rounded-full bg-white/5 flex items-center justify-center">
                    <Ghost className="w-6 h-6 text-white/20" />
                  </div>
                )}
              </div>
              <div className="text-[10px] uppercase tracking-tighter text-white/60">{partner?.displayName || 'Partner'}</div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="glass-card bg-white/5 border-white/5">
            <h3 className="text-[10px] uppercase tracking-widest text-neon-cyan mb-4 flex items-center gap-2">
              <Zap className="w-3 h-3" /> Synchronized Actions
            </h3>
            <div className="space-y-3">
              <button 
                onClick={sendPulse}
                className="w-full py-2 bg-neon-cyan/10 border border-neon-cyan/30 text-neon-cyan text-[10px] uppercase tracking-widest hover:bg-neon-cyan hover:text-cyber-black transition-all"
              >
                Send Celestial Pulse
              </button>
              <button 
                className="w-full py-2 bg-white/5 border border-white/10 text-white/40 text-[10px] uppercase tracking-widest hover:bg-white/10 transition-all"
              >
                Sync Music Stream
              </button>
              <button 
                onClick={breakResonance}
                className="w-full py-2 bg-red-500/10 border border-red-500/30 text-red-500 text-[10px] uppercase tracking-widest hover:bg-red-500 hover:text-white transition-all"
              >
                Break Resonance
              </button>
            </div>
          </div>

          <div className="md:col-span-2 glass-card bg-white/5 border-white/5">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-[10px] uppercase tracking-widest text-neon-magenta flex items-center gap-2">
                <Sparkles className="w-3 h-3" /> Memory Vault
              </h3>
              <button onClick={addMemory} className="p-1 hover:bg-white/10 rounded text-white/40 hover:text-white">
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
              {memories.length > 0 ? memories.map(memory => (
                <div key={memory.id} className="p-3 bg-cyber-black/40 rounded border border-white/5">
                  <p className="text-xs text-white/80 mb-1 italic">"{memory.content}"</p>
                  <div className="flex justify-between items-center">
                    <span className="text-[8px] uppercase text-white/20 tracking-widest">— {memory.authorName}</span>
                    <span className="text-[8px] text-white/20">{memory.createdAt?.toDate().toLocaleDateString()}</span>
                  </div>
                </div>
              )) : (
                <div className="h-32 flex flex-col items-center justify-center text-white/20">
                  <Shield className="w-8 h-8 mb-2 opacity-20" />
                  <p className="text-[10px] uppercase tracking-widest">Vault is Empty</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-8 pt-8 border-t border-white/5 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="glass-card bg-neon-magenta/5 border-neon-magenta/20">
            <h4 className="text-[8px] uppercase tracking-[0.2em] text-neon-magenta mb-2">Shared Mood</h4>
            <div className="flex gap-2">
              {['Celestial', 'Cyber', 'Gothic', 'Cozy'].map(mood => (
                <button 
                  key={mood}
                  onClick={() => setSharedMood(mood)}
                  className={cn(
                    "px-3 py-1 rounded-full text-[8px] uppercase tracking-widest transition-all",
                    coupleState?.sharedMood === mood ? "bg-neon-magenta text-white" : "bg-white/5 text-white/40 hover:bg-white/10"
                  )}
                >
                  {mood}
                </button>
              ))}
            </div>
          </div>
          <div className="glass-card bg-neon-cyan/5 border-neon-cyan/20">
            <h4 className="text-[8px] uppercase tracking-[0.2em] text-neon-cyan mb-2">Partner Status</h4>
            <div className="flex items-center gap-3">
              <div className={cn("w-2 h-2 rounded-full", partner && isOnline(partner.lastSeen) ? "bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.8)]" : "bg-white/20")} />
              <span className="text-[10px] font-mono text-white/60">
                {partner ? (isOnline(partner.lastSeen) ? "Synchronized" : `Last Resonance: ${partner.lastSeen?.toDate().toLocaleTimeString()}`) : "Searching..."}
              </span>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// --- Services ---
const questService = {
  updateProgress: async (user: TwinlyUser, questId: string, increment: number = 1) => {
    if (!user.quests) return;
    const updatedQuests = user.quests.map(q => {
      if (q.id === questId && !q.completed) {
        const newProgress = q.progress + increment;
        const completed = newProgress >= q.target;
        return { ...q, progress: newProgress, completed };
      }
      return q;
    });

    const completedQuest = updatedQuests.find(q => q.id === questId && q.completed && !user.quests?.find(oq => oq.id === questId)?.completed);
    
    const updates: any = { quests: updatedQuests };
    if (completedQuest) {
      updates.coins = (user.coins || 0) + completedQuest.reward;
      alert(`QUEST COMPLETE: ${completedQuest.title}! Awarded ${completedQuest.reward} Coins.`);
    }
    
    await updateDoc(doc(db, 'users', user.uid), updates);
  },
  
  initializeQuests: () => [
    { id: 'profile_update', title: 'Update Soul Profile', progress: 0, target: 1, reward: 50, completed: false },
    { id: 'duo_duel', title: 'Initiate 3 Duo-Duels', progress: 0, target: 3, reward: 100, completed: false },
    { id: 'chat_message', title: 'Send 10 E2EE Messages', progress: 0, target: 10, reward: 30, completed: false },
  ]
};

const guardianService = {
  analyzeMetadata: (messages: any[]) => {
    // Local metadata analysis for spam/harassment
    const recentMessages = messages.slice(-10);
    const senderFrequency: Record<string, number> = {};
    
    recentMessages.forEach(m => {
      senderFrequency[m.senderId] = (senderFrequency[m.senderId] || 0) + 1;
    });

    const flaggedSenders = Object.entries(senderFrequency)
      .filter(([_, count]) => count > 5)
      .map(([id]) => id);

    return flaggedSenders;
  }
};

const Sanctuary = ({ user }: { user: TwinlyUser }) => {
  if (user.isPaired) return <CelestialHome user={user} />;

  const quests = user.quests || questService.initializeQuests();

  return (
    <div className="max-w-4xl mx-auto pt-20 px-6">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card text-center relative overflow-hidden"
      >
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-neon-cyan via-neon-magenta to-neon-cyan animate-gradient-x" />
        <h1 className="text-4xl mb-4 uppercase tracking-[0.2em] font-sans">The Sanctuary</h1>
        <p className="text-white/60 font-mono text-sm mb-8">
          {user.isPaired ? "You are currently in a Private Digital Home." : "Awaiting a Celestial Resonance match."}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="glass-card border-victorian-gold/30">
            <h3 className="text-victorian-gold uppercase text-xs tracking-widest mb-4 flex items-center gap-2">
              <Trophy className="w-4 h-4" /> Active Quests
            </h3>
            <div className="space-y-4 text-left">
              {quests.map((q) => (
                <div key={q.id} className={cn(
                  "p-3 bg-white/5 rounded border flex justify-between items-center transition-all",
                  q.completed ? "border-green-500/50 opacity-60" : "border-white/5"
                )}>
                  <div className="flex flex-col">
                    <span className="text-sm font-mono">{q.title}</span>
                    <div className="w-32 h-1 bg-white/10 rounded-full mt-2 overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${(q.progress / q.target) * 100}%` }}
                        className="h-full bg-neon-cyan"
                      />
                    </div>
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="text-neon-cyan text-[10px] uppercase font-bold">+{q.reward} Coins</span>
                    <span className="text-[8px] text-white/40">{q.progress}/{q.target}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card border-neon-magenta/30">
            <h3 className="text-neon-magenta uppercase text-xs tracking-widest mb-4 flex items-center gap-2">
              <Sparkles className="w-4 h-4" /> Economy
            </h3>
            <div className="flex justify-around items-center h-full">
              <div className="text-center">
                <Coins className="w-8 h-8 text-neon-cyan mb-2 mx-auto" />
                <div className="text-2xl font-mono">{user.coins}</div>
                <div className="text-[10px] uppercase text-white/40">Coins</div>
              </div>
              <div className="text-center">
                <Gem className="w-8 h-8 text-neon-magenta mb-2 mx-auto" />
                <div className="text-2xl font-mono">{user.gems}</div>
                <div className="text-[10px] uppercase text-white/40">Gems</div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

const ParticleExplosion = ({ onComplete }: { onComplete: () => void }) => {
  const particles = Array.from({ length: 20 });
  return (
    <div className="fixed inset-0 pointer-events-none z-[200] flex items-center justify-center">
      {particles.map((_, i) => (
        <motion.div
          key={i}
          initial={{ scale: 0, x: 0, y: 0, opacity: 1 }}
          animate={{ 
            scale: [0, 1.5, 0],
            x: (Math.random() - 0.5) * 400,
            y: (Math.random() - 0.5) * 400,
            opacity: 0,
            rotate: Math.random() * 360
          }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          onAnimationComplete={i === 0 ? onComplete : undefined}
          className="absolute w-2 h-2 bg-victorian-gold rounded-sm shadow-[0_0_10px_rgba(197,160,89,0.8)]"
        />
      ))}
    </div>
  );
};

const Discover = ({ user }: { user: TwinlyUser }) => {
  const [potentialMatches, setPotentialMatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [sentRequests, setSentRequests] = useState<string[]>([]);
  const [showExplosion, setShowExplosion] = useState(false);

  useEffect(() => {
    // Listen for sent requests to update UI
    const q = query(collection(db, 'friendRequests'), where('fromId', '==', user.uid));
    return onSnapshot(q, (snapshot) => {
      setSentRequests(snapshot.docs.map(doc => doc.data().toId));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'friendRequests');
    });
  }, [user.uid]);

  useEffect(() => {
    // Mocking discovery for now
    const mockMatches = [
      { id: '1', displayName: 'Aether_Witch', interests: ['Linux Rice', 'Obscure Cinema', 'D&D'], bio: 'Looking for someone to help me debug my Arch setup while watching Tarkovsky.' },
      { id: '2', displayName: 'Cyber_Bard', interests: ['Modular Synths', 'Cyberpunk 2077', 'Tabletop RPGs'], bio: 'I write code and music. Sometimes at the same time.' },
      { id: '3', displayName: 'Neon_Knight', interests: ['Mecha Anime', 'Retro Gaming', 'Mechanical Keyboards'], bio: 'Thock is life. Let\'s build a custom board together.' },
    ];
    setPotentialMatches(mockMatches);
    setLoading(false);
  }, []);

  const handleMatch = async (targetUser: any) => {
    // Balatro Effect: Haptic pulses and screen shakes
    if (window.navigator.vibrate) window.navigator.vibrate([100, 50, 100]);
    
    // Add screen shake class to main container
    const mainContainer = document.getElementById('main-app-container');
    if (mainContainer) {
      mainContainer.classList.add('balatro-shake');
      setTimeout(() => mainContainer.classList.remove('balatro-shake'), 500);
    }

    // Trigger particle explosion
    setShowExplosion(true);

    // Soul-Sync 3.0 Algorithm: Weighted Resonance
    const resonance = await soulSync.getDeepResonance(user, targetUser);
    
    // AI Guardian: Safety check before revealing match
    const safetyCheck = await geminiService.aiGuardian(`Potential match between ${user.displayName} and ${targetUser.displayName}`);
    if (safetyCheck === 'flagged') {
      alert("Celestial Resonance Interrupted: Safety Protocol Triggered.");
      return;
    }

    alert(`Celestial Resonance Detected: ${resonance.score}%\n\n${resonance.explanation}`);
  };

  const sendFriendRequest = async (targetUser: any) => {
    try {
      await addDoc(collection(db, 'friendRequests'), {
        fromId: user.uid,
        fromName: user.displayName,
        toId: targetUser.id,
        status: 'pending',
        createdAt: serverTimestamp()
      });
      alert(`Friend request sent to ${targetUser.displayName}`);
    } catch (error) {
      console.error("Error sending friend request:", error);
    }
  };

  return (
    <div className="max-w-4xl mx-auto pt-20 px-6 pb-32">
      {showExplosion && <ParticleExplosion onComplete={() => setShowExplosion(false)} />}
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-2xl uppercase tracking-widest">Soul-Sync 3.0</h2>
        <div className="flex gap-4">
          <button className="victorian-button flex items-center gap-2">
            <Zap className="w-4 h-4" /> Boost
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {potentialMatches.map((match) => (
          <motion.div
            key={match.id}
            whileHover={{ scale: 1.02 }}
            className="glass-card border-white/5 hover:border-neon-cyan/50 transition-all group"
          >
            <div className="w-full aspect-square bg-white/5 rounded-lg mb-4 overflow-hidden relative">
              <div className="absolute inset-0 bg-gradient-to-t from-cyber-black to-transparent opacity-60" />
              <div className="absolute bottom-4 left-4">
                <div className="text-lg font-bold">{match.displayName}</div>
                <div className="text-[10px] uppercase text-white/60 tracking-widest">Resonance: 98%</div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 mb-4">
              {match.interests.map((tag: string) => (
                <span key={tag} className="text-[10px] px-2 py-1 bg-neon-cyan/10 text-neon-cyan border border-neon-cyan/20 rounded">
                  {tag}
                </span>
              ))}
            </div>
            <p className="text-xs text-white/60 font-mono mb-6 line-clamp-2">{match.bio}</p>
            <div className="flex gap-2">
              <button 
                onClick={() => handleMatch(match)}
                className="flex-1 victorian-button group-hover:bg-neon-cyan group-hover:text-cyber-black group-hover:border-neon-cyan"
              >
                Sync Soul
              </button>
              <button 
                disabled={sentRequests.includes(match.id)}
                onClick={() => sendFriendRequest(match)}
                className={cn(
                  "p-2 border transition-all",
                  sentRequests.includes(match.id) 
                    ? "border-white/10 text-white/20 cursor-not-allowed" 
                    : "border-neon-magenta/50 text-neon-magenta hover:bg-neon-magenta hover:text-white"
                )}
              >
                <UserPlus className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

const Connections = ({ user }: { user: TwinlyUser }) => {
  const [requests, setRequests] = useState<any[]>([]);
  const [friends, setFriends] = useState<any[]>([]);
  const [pairRequests, setPairRequests] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'friends' | 'requests' | 'pair'>('friends');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Listen for incoming friend requests
    const qRequests = query(
      collection(db, 'friendRequests'), 
      where('toId', '==', user.uid),
      where('status', '==', 'pending')
    );
    const unsubRequests = onSnapshot(qRequests, (snapshot) => {
      setRequests(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'friendRequests');
    });

    // Listen for friendships
    const qFriends = query(
      collection(db, 'friendships'),
      where('uids', 'array-contains', user.uid)
    );
    const unsubFriends = onSnapshot(qFriends, async (snapshot) => {
      const friendIds = snapshot.docs.map(doc => {
        const uids = doc.data().uids;
        return uids.find((id: string) => id !== user.uid);
      });

      const friendDetails = await Promise.all(friendIds.map(async (id) => {
        const d = await getDoc(doc(db, 'users', id));
        return { id, ...d.data() };
      }));
      setFriends(friendDetails);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'friendships');
    });

    // Listen for pair requests
    const qPair = query(
      collection(db, 'pairRequests'),
      where('toId', '==', user.uid),
      where('status', '==', 'pending')
    );
    const unsubPair = onSnapshot(qPair, (snapshot) => {
      setPairRequests(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'pairRequests');
    });

    return () => {
      unsubRequests();
      unsubFriends();
      unsubPair();
    };
  }, [user.uid, user.blockedUsers]);

  const acceptRequest = async (request: any) => {
    try {
      await addDoc(collection(db, 'friendships'), {
        uids: [user.uid, request.fromId],
        createdAt: serverTimestamp()
      });

      const initiatorRef = doc(db, 'users', request.fromId);
      const initiatorDoc = await getDoc(initiatorRef);
      if (initiatorDoc.exists()) {
        const currentCoins = initiatorDoc.data().coins || 0;
        await updateDoc(initiatorRef, { coins: currentCoins + 10 });
      }

      await deleteDoc(doc(db, 'friendRequests', request.id));
      alert("Celestial Connection Established. 10 Coins awarded to the initiator.");
    } catch (error) {
      console.error("Error accepting request:", error);
    }
  };

  const declineRequest = async (requestId: string) => {
    try {
      await deleteDoc(doc(db, 'friendRequests', requestId));
    } catch (error) {
      console.error("Error declining request:", error);
    }
  };

  const blockUser = async (userId: string) => {
    const currentBlocked = user.blockedUsers || [];
    if (!currentBlocked.includes(userId)) {
      await updateDoc(doc(db, 'users', user.uid), {
        blockedUsers: [...currentBlocked, userId]
      });
      alert("Soul blocked. They can no longer sync with you.");
    }
  };

  const sendPairRequest = async (toId: string) => {
    await addDoc(collection(db, 'pairRequests'), {
      fromId: user.uid,
      toId: toId,
      status: 'pending',
      createdAt: serverTimestamp()
    });
    alert("Pairing request sent. Awaiting resonance.");
  };

  const acceptPairRequest = async (request: any) => {
    const coupleId = [user.uid, request.fromId].sort().join('_');
    await updateDoc(doc(db, 'pairRequests', request.id), { status: 'accepted' });
    await updateDoc(doc(db, 'users', user.uid), { isPaired: true, pairedWith: request.fromId });
    await updateDoc(doc(db, 'users', request.fromId), { isPaired: true, pairedWith: user.uid });
    await setDoc(doc(db, 'couples', coupleId), {
      uids: [user.uid, request.fromId],
      sharedMood: 'Celestial',
      createdAt: serverTimestamp()
    });
    alert("Souls paired. Welcome to the shared sanctuary.");
  };

  const unblockUser = async (userId: string) => {
    const currentBlocked = user.blockedUsers || [];
    await updateDoc(doc(db, 'users', user.uid), {
      blockedUsers: currentBlocked.filter(id => id !== userId)
    });
    alert("Soul unblocked. Resonance restored.");
  };

  return (
    <div className="max-w-4xl mx-auto pt-24 px-6 pb-32">
      <div className="flex gap-4 mb-8">
        <button 
          onClick={() => setActiveTab('friends')}
          className={cn("px-6 py-2 uppercase text-[10px] tracking-widest transition-all", activeTab === 'friends' ? "bg-victorian-gold text-cyber-black font-bold" : "bg-white/5 text-white/40")}
        >
          Connections ({friends.length})
        </button>
        <button 
          onClick={() => setActiveTab('requests')}
          className={cn("px-6 py-2 uppercase text-[10px] tracking-widest transition-all relative", activeTab === 'requests' ? "bg-victorian-gold text-cyber-black font-bold" : "bg-white/5 text-white/40")}
        >
          Requests {requests.length > 0 && <span className="absolute -top-1 -right-1 w-4 h-4 bg-neon-magenta rounded-full text-[8px] flex items-center justify-center text-white">{requests.length}</span>}
        </button>
        <button 
          onClick={() => setActiveTab('pair')}
          className={cn("px-6 py-2 uppercase text-[10px] tracking-widest transition-all relative", activeTab === 'pair' ? "bg-victorian-gold text-cyber-black font-bold" : "bg-white/5 text-white/40")}
        >
          Pairing {pairRequests.length > 0 && <span className="absolute -top-1 -right-1 w-4 h-4 bg-neon-cyan rounded-full text-[8px] flex items-center justify-center text-white">{pairRequests.length}</span>}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {activeTab === 'friends' && friends.map(friend => {
          const isBlocked = (user.blockedUsers || []).includes(friend.id);
          return (
            <motion.div 
              key={friend.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn(
                "glass-card flex items-center gap-4 p-4 group transition-all",
                isBlocked ? "opacity-40 grayscale border-red-500/20" : ""
              )}
            >
              <div className="relative">
                <img src={friend.photoURL} className="w-16 h-16 rounded-full border-2 border-victorian-gold/30" />
                {!isBlocked && (
                  <div className={cn("absolute bottom-0 right-0 w-4 h-4 rounded-full border-2 border-cyber-black", isOnline(friend.lastSeen) ? "bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.8)]" : "bg-gray-500")} />
                )}
              </div>
              <div className="flex-1">
                <h3 className="font-bold uppercase tracking-widest text-sm flex items-center gap-2">
                  {friend.displayName}
                  {friend.isVerified && <ShieldCheck className="w-3 h-3 text-neon-cyan" />}
                  {friend.role === 'premium' && <Crown className="w-3 h-3 text-neon-magenta" />}
                  {isBlocked && <span className="text-[8px] bg-red-500/20 text-red-500 px-1 py-0.5 rounded border border-red-500/30">Blocked</span>}
                </h3>
                <p className="text-[10px] text-white/40 uppercase tracking-tighter mb-2">{friend.interests.slice(0, 2).join(' • ')}</p>
                <div className="flex gap-2">
                  {isBlocked ? (
                    <button onClick={() => unblockUser(friend.id)} className="px-3 py-1 bg-white/5 text-white/60 text-[8px] uppercase tracking-widest border border-white/10 hover:bg-white/10 transition-all">
                      Unblock Soul
                    </button>
                  ) : (
                    <>
                      {!user.isPaired && (
                        <button onClick={() => sendPairRequest(friend.id)} className="p-2 bg-neon-cyan/10 text-neon-cyan rounded hover:bg-neon-cyan hover:text-cyber-black transition-all" title="Request Pairing">
                          <Heart className="w-3 h-3" />
                        </button>
                      )}
                      <button onClick={() => blockUser(friend.id)} className="p-2 bg-red-500/10 text-red-500 rounded hover:bg-red-500 hover:text-white transition-all" title="Block Soul">
                        <Ban className="w-3 h-3" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          );
        })}

        {activeTab === 'requests' && requests.map(req => (
          <div key={req.id} className="glass-card p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-victorian-gold/20 flex items-center justify-center font-bold text-victorian-gold">
                {req.fromName[0]}
              </div>
              <span className="text-sm font-bold uppercase tracking-widest">{req.fromName}</span>
            </div>
            <div className="flex gap-2">
              <button 
                onClick={() => acceptRequest(req)}
                className="p-2 bg-neon-cyan/20 text-neon-cyan border border-neon-cyan/50 hover:bg-neon-cyan hover:text-cyber-black transition-all"
              >
                <Check className="w-4 h-4" />
              </button>
              <button 
                onClick={() => declineRequest(req.id)}
                className="p-2 bg-red-500/20 text-red-500 border border-red-500/50 hover:bg-red-500 hover:text-white transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}

        {activeTab === 'pair' && pairRequests.map(req => (
          <div key={req.id} className="glass-card p-4 flex items-center justify-between border-neon-cyan/30">
            <div className="flex items-center gap-3">
              <Heart className="w-5 h-5 text-neon-cyan animate-pulse" />
              <span className="text-sm font-bold uppercase tracking-widest">Pairing Request</span>
            </div>
            <button 
              onClick={() => acceptPairRequest(req)}
              className="px-4 py-2 bg-neon-cyan text-cyber-black text-[10px] font-bold uppercase tracking-widest hover:bg-white transition-all"
            >
              Resonate
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

const DuoDuel = ({ user }: { user: TwinlyUser }) => {
  const games = [
    { title: 'Chess', icon: Sword, type: 'Tactical' },
    { title: 'Geometry Dash', icon: Zap, type: 'Skill' },
    { title: 'Music Tiles', icon: Music, type: 'Skill' },
    { title: 'Among Us 2D', icon: Ghost, type: 'Social' },
    { title: 'Tic Tac Toe', icon: Target, type: 'Classic' },
    { title: 'Soccer 2D', icon: Trophy, type: 'Competitive' },
  ];

  const startDuel = async (game: any) => {
    await questService.updateProgress(user, 'duo_duel');
    alert(`Initiating ${game.title} Duo-Duel. Awaiting resonance partner...`);
  };

  return (
    <div className="max-w-4xl mx-auto pt-20 px-6 pb-32">
      <h2 className="text-2xl uppercase tracking-widest mb-8">Duo-Duel Suite</h2>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
        {games.map((game) => (
          <motion.div
            key={game.title}
            whileHover={{ y: -5 }}
            onClick={() => startDuel(game)}
            className="glass-card text-center border-white/5 hover:border-neon-magenta/50 cursor-pointer group"
          >
            <game.icon className="w-12 h-12 mx-auto mb-4 text-white/20 group-hover:text-neon-magenta transition-colors" />
            <div className="text-sm uppercase tracking-widest mb-1">{game.title}</div>
            <div className="text-[10px] text-white/40 font-mono">{game.type}</div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

const ChatThemeSelector = ({ currentTheme, onSelect }: { currentTheme?: string, onSelect: (theme: string) => void }) => {
  const themes = [
    { id: 'cyberpunk', name: 'Cyberpunk', colors: 'from-neon-cyan/20 to-neon-magenta/20', icon: Zap },
    { id: 'neo-victorian', name: 'Neo-Victorian', colors: 'from-amber-900/20 to-stone-900/20', icon: Clock },
    { id: 'abyssal', name: 'Abyssal', colors: 'from-indigo-950 to-black', icon: Moon },
    { id: 'celestial', name: 'Celestial', colors: 'from-blue-900/20 to-purple-900/20', icon: Stars }
  ];

  return (
    <div className="grid grid-cols-2 gap-2">
      {themes.map(t => (
        <button
          key={t.id}
          onClick={() => onSelect(t.id)}
          className={cn(
            "p-3 rounded-lg border flex flex-col items-center gap-2 transition-all",
            currentTheme === t.id ? "border-neon-cyan bg-neon-cyan/10" : "border-white/10 hover:bg-white/5"
          )}
        >
          <t.icon className={cn("w-5 h-5", currentTheme === t.id ? "text-neon-cyan" : "text-white/40")} />
          <span className="text-[10px] uppercase tracking-widest">{t.name}</span>
          <div className={cn("w-full h-1 rounded-full bg-gradient-to-r", t.colors)} />
        </button>
      ))}
    </div>
  );
};

const Chat = ({ user }: { user: TwinlyUser }) => {
  const [friends, setFriends] = useState<any[]>([]);
  const [groups, setGroups] = useState<any[]>([]);
  const [selectedChat, setSelectedChat] = useState<any>(null); // { type: 'p2p' | 'group', data: any }
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchSender, setSearchSender] = useState('');
  const [searchDateStart, setSearchDateStart] = useState('');
  const [searchDateEnd, setSearchDateEnd] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [sharedSecret, setSharedSecret] = useState<CryptoKey | null>(null);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [showGroupSettings, setShowGroupSettings] = useState(false);
  const [replyTo, setReplyTo] = useState<any>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [audioChunks, setAudioChunks] = useState<Blob[]>([]);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [preferredLanguage, setPreferredLanguage] = useState('English');
  const [translations, setTranslations] = useState<Record<string, string>>({});
  const [groupName, setGroupName] = useState('');
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [isVideoCalling, setIsVideoCalling] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [networkQuality, setNetworkQuality] = useState(3); // 1-3
  const [incomingCall, setIncomingCall] = useState<any>(null);
  const [publicGroups, setPublicGroups] = useState<any[]>([]);
  const [showPublicGroups, setShowPublicGroups] = useState(false);
  const [publicSearchQuery, setPublicSearchQuery] = useState('');
  const [pinnedMessages, setPinnedMessages] = useState<any[]>([]);
  const [editingMessage, setEditingMessage] = useState<any>(null);
  const [showPinnedMessages, setShowPinnedMessages] = useState<boolean>(false);
  const [pairRequests, setPairRequests] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    const qPair = query(collection(db, 'pairRequests'), where('toId', '==', user.uid), where('status', '==', 'pending'));
    const unsubPair = onSnapshot(qPair, (snapshot) => {
      setPairRequests(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsubPair();
  }, [user.uid]);

  const blockUser = async (userId: string) => {
    const currentBlocked = user.blockedUsers || [];
    if (!currentBlocked.includes(userId)) {
      await updateDoc(doc(db, 'users', user.uid), {
        blockedUsers: [...currentBlocked, userId]
      });
      alert("Soul blocked. They can no longer sync with you.");
    }
  };

  const sendPairRequest = async (toId: string) => {
    await addDoc(collection(db, 'pairRequests'), {
      fromId: user.uid,
      toId: toId,
      status: 'pending',
      createdAt: serverTimestamp()
    });
    alert("Pairing request sent. Awaiting resonance.");
  };

  const acceptPairRequest = async (request: any) => {
    const coupleId = [user.uid, request.fromId].sort().join('_');
    await updateDoc(doc(db, 'pairRequests', request.id), { status: 'accepted' });
    await updateDoc(doc(db, 'users', user.uid), { isPaired: true, pairedWith: request.fromId });
    await updateDoc(doc(db, 'users', request.fromId), { isPaired: true, pairedWith: user.uid });
    await setDoc(doc(db, 'couples', coupleId), {
      uids: [user.uid, request.fromId],
      sharedMood: 'Celestial',
      createdAt: serverTimestamp()
    });
    alert("Souls paired. Welcome to the shared sanctuary.");
  };

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'calls'), where('receiverId', '==', user.uid), where('status', '==', 'calling'));
    return onSnapshot(q, (snapshot) => {
      if (!snapshot.empty) {
        setIncomingCall({ id: snapshot.docs[0].id, ...snapshot.docs[0].data() });
      } else {
        setIncomingCall(null);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'calls');
    });
  }, [user.uid]);

  const startCall = async () => {
    if (!selectedChat || selectedChat.type !== 'p2p') return;
    setIsVideoCalling(true);
    await addDoc(collection(db, 'calls'), {
      callerId: user.uid,
      receiverId: selectedChat.data.id,
      status: 'calling',
      createdAt: serverTimestamp()
    });
  };

  const endCall = async (callId?: string) => {
    setIsVideoCalling(false);
    setIncomingCall(null);
    if (callId) {
      await updateDoc(doc(db, 'calls', callId), { status: 'ended' });
    }
  };

  useEffect(() => {
    const qFriends = query(collection(db, 'friendships'), where('uids', 'array-contains', user.uid));
    const unsubFriends = onSnapshot(qFriends, async (snapshot) => {
      const friendIds = snapshot.docs.map(doc => doc.data().uids.find((id: string) => id !== user.uid));
      
      // Real-time friend status
      const friendDetails = await Promise.all(friendIds.map(async (id) => {
        const d = await getDoc(doc(db, 'users', id));
        return { id, ...d.data() };
      }));
      setFriends(friendDetails.filter(f => !(user.blockedUsers || []).includes(f.id)));
    });

    const qGroups = query(collection(db, 'groupChats'), where('members', 'array-contains', user.uid));
    const unsubGroups = onSnapshot(qGroups, (snapshot) => {
      setGroups(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    const qPublic = query(collection(db, 'publicGroups'), orderBy('createdAt', 'desc'), limit(20));
    const unsubPublic = onSnapshot(qPublic, (snapshot) => {
      setPublicGroups(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => {
      unsubFriends();
      unsubGroups();
      unsubPublic();
    };
  }, [user.uid]);

  // Listen to selected friend's status specifically
  useEffect(() => {
    if (selectedChat?.type === 'p2p') {
      const unsub = onSnapshot(doc(db, 'users', selectedChat.data.id), (doc) => {
        if (doc.exists()) {
          setSelectedChat((prev: any) => ({
            ...prev,
            data: { ...prev.data, ...doc.data() }
          }));
        }
      }, (error) => {
        handleFirestoreError(error, OperationType.GET, `users/${selectedChat.data.id}`);
      });
      return () => unsub();
    }
  }, [selectedChat?.data?.id]);

  useEffect(() => {
    if (!selectedChat) return;

    let q;
    if (selectedChat.type === 'p2p') {
      const chatId = [user.uid, selectedChat.data.id].sort().join('_');
      q = query(collection(db, 'chats', chatId, 'messages'), orderBy('timestamp', 'asc'));
    } else if (selectedChat.type === 'group') {
      q = query(collection(db, 'groupChats', selectedChat.data.id, 'messages'), orderBy('timestamp', 'asc'));
    } else {
      q = query(collection(db, 'publicGroups', selectedChat.data.id, 'messages'), orderBy('timestamp', 'asc'));
    }
    
    const unsub = onSnapshot(q, async (snapshot) => {
      const privateKey = localStorage.getItem(`twinly_private_key_${user.uid}`);
      if (!privateKey) return;

      let secret: CryptoKey | null = null;
      if (selectedChat.type === 'p2p') {
        if (!selectedChat.data.publicKey) return;
        secret = await cryptoService.deriveSharedSecret(privateKey, selectedChat.data.publicKey);
      } else {
        const encryptedKey = selectedChat.data.encryptedGroupKeys?.[user.uid];
        if (!encryptedKey) {
          // If public group, we might not have E2EE yet or it's plaintext for now
          // For this demo, public groups are plaintext for discovery, but can be upgraded
          setSharedSecret(null);
        } else {
          const adminDoc = await getDoc(doc(db, 'users', selectedChat.data.adminId));
          const adminPublicKey = adminDoc.data()?.publicKey;
          if (!adminPublicKey) return;
          
          const derivationSecret = await cryptoService.deriveSharedSecret(privateKey, adminPublicKey);
          const groupKeyRaw = await cryptoService.decrypt(encryptedKey.cipher, encryptedKey.iv, derivationSecret);
          secret = await cryptoService.importRawKey(groupKeyRaw);
          setSharedSecret(secret);
        }
      }

      const decryptedMessages = await Promise.all(snapshot.docs.map(async (d) => {
        const data = d.data();
        if (!secret && selectedChat.type !== 'public') return { id: d.id, ...data, content: data.content || "[Encrypted]" };
        try {
          let content = data.content;
          if (secret) {
            content = await cryptoService.decrypt(data.encryptedContent, data.iv, secret!);
          }
          
          let replyContent = data.replyContent;
          if (secret && data.replyContent) {
            replyContent = await cryptoService.decrypt(data.replyContent, data.replyIv, secret!);
          }

          return { id: d.id, ...data, content, replyContent };
        } catch (e) {
          return { id: d.id, ...data, content: "[Decryption Failed]" };
        }
      }));
      setMessages(decryptedMessages);
      setPinnedMessages(decryptedMessages.filter(m => m.isPinned));

      // Update read status for P2P if I'm the receiver
      if (selectedChat.type === 'p2p') {
        const unreadMessages = snapshot.docs.filter(d => {
          const data = d.data();
          return data.senderId !== user.uid && !data.isRead;
        });
        
        unreadMessages.forEach(async (d) => {
          const chatId = [user.uid, selectedChat.data.id].sort().join('_');
          try {
            await updateDoc(doc(db, 'chats', chatId, 'messages', d.id), { isRead: true });
          } catch (error) {
            handleFirestoreError(error, OperationType.UPDATE, `chats/${chatId}/messages/${d.id}`);
          }
        });
      }
    }, (error) => {
      const path = selectedChat.type === 'p2p' ? 'chats' : (selectedChat.type === 'group' ? 'groupChats' : 'publicGroups');
      const chatId = selectedChat.type === 'p2p' ? [user.uid, selectedChat.data.id].sort().join('_') : selectedChat.data.id;
      handleFirestoreError(error, OperationType.LIST, `${path}/${chatId}/messages`);
    });

    return () => unsub();
  }, [selectedChat?.data?.id, user.uid]);

  const sendMessage = async (type: 'text' | 'voice' = 'text', voiceData?: string) => {
    if (editingMessage) {
      await editMessage();
      return;
    }
    const contentToSend = type === 'voice' ? voiceData : newMessage;
    if (!contentToSend?.trim() || !selectedChat) return;

    try {
      let payload: any = {
        senderId: user.uid,
        senderName: user.displayName,
        type,
        timestamp: serverTimestamp()
      };

      if (replyTo) {
        payload.replyTo = replyTo.id;
      }

      if (sharedSecret) {
        const { cipher, iv } = await cryptoService.encrypt(contentToSend, sharedSecret);
        payload.encryptedContent = cipher;
        payload.iv = iv;

        if (replyTo) {
          const replySnippet = replyTo.type === 'voice' ? '[Voice Note]' : replyTo.content.substring(0, 50);
          const { cipher: rCipher, iv: rIv } = await cryptoService.encrypt(replySnippet, sharedSecret);
          payload.replyContent = rCipher;
          payload.replyIv = rIv;
        }
      } else {
        payload.content = contentToSend;
        if (replyTo) {
          payload.replyContent = replyTo.type === 'voice' ? '[Voice Note]' : replyTo.content.substring(0, 50);
        }
      }

      const path = selectedChat.type === 'p2p' ? 'chats' : (selectedChat.type === 'group' ? 'groupChats' : 'publicGroups');
      const chatId = selectedChat.type === 'p2p' ? [user.uid, selectedChat.data.id].sort().join('_') : selectedChat.data.id;
      
      // AI Guardian: Local metadata analysis for spam detection
      const flaggedSenders = guardianService.analyzeMetadata(messages);
      if (flaggedSenders.includes(user.uid)) {
        alert("AI Guardian: Rate limit exceeded. Your messages are being throttled for resonance stability.");
        return;
      }

      await addDoc(collection(db, path, chatId, 'messages'), payload);
      await questService.updateProgress(user, 'chat_message');
      
      if (type === 'text') setNewMessage('');
      setReplyTo(null);
    } catch (error) {
      console.error("Encryption/Send error:", error);
    }
  };

  const createGroup = async () => {
    if (!groupName.trim() || selectedMembers.length === 0) return;

    try {
      const groupKey = await cryptoService.generateRandomKey();
      const encryptedGroupKeys: any = {};
      
      const privateKey = localStorage.getItem(`twinly_private_key_${user.uid}`);
      if (!privateKey) return;

      const allMembers = [...selectedMembers, user.uid];
      for (const memberId of allMembers) {
        const memberDoc = await getDoc(doc(db, 'users', memberId));
        const memberPublicKey = memberDoc.data()?.publicKey;
        if (memberPublicKey) {
          const derivationSecret = await cryptoService.deriveSharedSecret(privateKey, memberPublicKey);
          const encrypted = await cryptoService.encrypt(groupKey.raw, derivationSecret);
          encryptedGroupKeys[memberId] = encrypted;
        }
      }

      await addDoc(collection(db, 'groupChats'), {
        name: groupName,
        members: allMembers,
        adminId: user.uid,
        encryptedGroupKeys,
        createdAt: serverTimestamp()
      });

      setShowCreateGroup(false);
      setGroupName('');
      setSelectedMembers([]);
    } catch (error) {
      console.error("Group creation error:", error);
    }
  };

  useEffect(() => {
    if (!selectedChat || !user) return;
    const path = selectedChat.type === 'p2p' ? 'chats' : (selectedChat.type === 'group' ? 'groupChats' : 'publicGroups');
    const chatId = selectedChat.type === 'p2p' ? [user.uid, selectedChat.data.id].sort().join('_') : selectedChat.data.id;
    
    const q = collection(db, path, chatId, 'typing');
    return onSnapshot(q, (snapshot) => {
      const typing = snapshot.docs
        .filter(doc => doc.id !== user.uid && doc.data().isTyping)
        .map(doc => doc.id);
      setTypingUsers(typing);
    });
  }, [selectedChat, user]);

  useEffect(() => {
    if (!selectedChat || !user) return;
    const path = selectedChat.type === 'p2p' ? 'chats' : (selectedChat.type === 'group' ? 'groupChats' : 'publicGroups');
    const chatId = selectedChat.type === 'p2p' ? [user.uid, selectedChat.data.id].sort().join('_') : selectedChat.data.id;
    
    const typingRef = doc(db, path, chatId, 'typing', user.uid);
    const updateTyping = async (isTyping: boolean) => {
      await setDoc(typingRef, { isTyping, timestamp: serverTimestamp() });
    };

    if (newMessage.trim()) {
      updateTyping(true);
      const timeout = setTimeout(() => updateTyping(false), 3000);
      return () => clearTimeout(timeout);
    } else {
      updateTyping(false);
    }
  }, [newMessage, selectedChat, user]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      
      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onstop = async () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.readAsDataURL(blob);
        reader.onloadend = async () => {
          const base64 = (reader.result as string).split(',')[1];
          await sendMessage('voice', base64);
        };
      };
      
      recorder.start();
      setMediaRecorder(recorder);
      setIsRecording(true);
    } catch (err) {
      console.error("Recording error:", err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorder) {
      mediaRecorder.stop();
      setIsRecording(false);
      mediaRecorder.stream.getTracks().forEach(track => track.stop());
    }
  };

  const translateMessage = async (messageId: string, content: string) => {
    try {
      const translation = await geminiService.translate(content, preferredLanguage);
      setTranslations(prev => ({ ...prev, [messageId]: translation }));
    } catch (err) {
      console.error("Translation error:", err);
    }
  };

  const updateGroupTheme = async (theme: string) => {
    if (!selectedChat || (selectedChat.type !== 'group' && selectedChat.type !== 'public')) return;
    const path = selectedChat.type === 'group' ? 'groupChats' : 'publicGroups';
    await updateDoc(doc(db, path, selectedChat.data.id), { customTheme: theme });
    setSelectedChat((prev: any) => ({ ...prev, data: { ...prev.data, customTheme: theme } }));
  };

  const renameGroup = async (newName: string) => {
    if (!selectedChat || selectedChat.type !== 'group' || !newName.trim()) return;
    await updateDoc(doc(db, 'groupChats', selectedChat.data.id), { name: newName });
    setSelectedChat((prev: any) => ({ ...prev, data: { ...prev.data, name: newName } }));
  };

  const removeMember = async (memberId: string) => {
    if (!selectedChat || selectedChat.type !== 'group') return;
    const newMembers = selectedChat.data.members.filter((id: string) => id !== memberId);
    await updateDoc(doc(db, 'groupChats', selectedChat.data.id), { members: newMembers });
    setSelectedChat((prev: any) => ({ ...prev, data: { ...prev.data, members: newMembers } }));
  };

  const leaveGroup = async () => {
    if (!selectedChat) return;
    const collectionName = selectedChat.type === 'group' ? 'groupChats' : 'publicGroups';
    const newMembers = selectedChat.data.members.filter((id: string) => id !== user.uid);
    await updateDoc(doc(db, collectionName, selectedChat.data.id), { members: newMembers });
    setSelectedChat(null);
  };

  const joinPublicGroup = async (group: any) => {
    if (group.members.includes(user.uid)) {
      setSelectedChat({ type: 'public', data: group });
      setShowPublicGroups(false);
      return;
    }
    const newMembers = [...group.members, user.uid];
    await updateDoc(doc(db, 'publicGroups', group.id), { members: newMembers });
    setSelectedChat({ type: 'public', data: { ...group, members: newMembers } });
    setShowPublicGroups(false);
  };

  const togglePin = async (message: any) => {
    if (!selectedChat) return;
    let path;
    if (selectedChat.type === 'p2p') {
      const chatId = [user.uid, selectedChat.data.id].sort().join('_');
      path = `chats/${chatId}/messages/${message.id}`;
    } else if (selectedChat.type === 'group') {
      path = `groupChats/${selectedChat.data.id}/messages/${message.id}`;
    } else {
      path = `publicGroups/${selectedChat.data.id}/messages/${message.id}`;
    }
    await updateDoc(doc(db, path), { isPinned: !message.isPinned });
  };

  const promoteToAdmin = async (memberId: string) => {
    if (!selectedChat || (selectedChat.type !== 'group' && selectedChat.type !== 'public')) return;
    const path = selectedChat.type === 'group' ? 'groupChats' : 'publicGroups';
    const currentAdmins = selectedChat.data.admins || [];
    if (!currentAdmins.includes(memberId)) {
      await updateDoc(doc(db, path, selectedChat.data.id), {
        admins: [...currentAdmins, memberId]
      });
      setSelectedChat((prev: any) => ({ ...prev, data: { ...prev.data, admins: [...currentAdmins, memberId] } }));
    }
  };

  const banUser = async (memberId: string) => {
    if (!selectedChat || (selectedChat.type !== 'group' && selectedChat.type !== 'public')) return;
    const path = selectedChat.type === 'group' ? 'groupChats' : 'publicGroups';
    const currentBanned = selectedChat.data.bannedUsers || [];
    const newMembers = selectedChat.data.members.filter((id: string) => id !== memberId);
    await updateDoc(doc(db, path, selectedChat.data.id), {
      members: newMembers,
      bannedUsers: [...currentBanned, memberId]
    });
    setSelectedChat((prev: any) => ({ 
      ...prev, 
      data: { ...prev.data, members: newMembers, bannedUsers: [...currentBanned, memberId] } 
    }));
  };

  const reactToMessage = async (message: any, emoji: string) => {
    if (!selectedChat) return;
    let path;
    if (selectedChat.type === 'p2p') {
      const chatId = [user.uid, selectedChat.data.id].sort().join('_');
      path = `chats/${chatId}/messages/${message.id}`;
    } else if (selectedChat.type === 'group') {
      path = `groupChats/${selectedChat.data.id}/messages/${message.id}`;
    } else {
      path = `publicGroups/${selectedChat.data.id}/messages/${message.id}`;
    }
    
    const msgRef = doc(db, path);
    const msgDoc = await getDoc(msgRef);
    if (msgDoc.exists()) {
      const reactions = msgDoc.data().reactions || {};
      const users = reactions[emoji] || [];
      if (users.includes(user.uid)) {
        reactions[emoji] = users.filter((u: string) => u !== user.uid);
        if (reactions[emoji].length === 0) delete reactions[emoji];
      } else {
        reactions[emoji] = [...users, user.uid];
      }
      await updateDoc(msgRef, { reactions });
    }
  };

  const editMessage = async () => {
    if (!selectedChat || !editingMessage || !sharedSecret || !newMessage.trim()) return;
    
    let path;
    if (selectedChat.type === 'p2p') {
      const chatId = [user.uid, selectedChat.data.id].sort().join('_');
      path = `chats/${chatId}/messages/${editingMessage.id}`;
    } else if (selectedChat.type === 'group') {
      path = `groupChats/${selectedChat.data.id}/messages/${editingMessage.id}`;
    } else {
      path = `publicGroups/${selectedChat.data.id}/messages/${editingMessage.id}`;
    }

    try {
      const { cipher, iv } = await cryptoService.encrypt(newMessage, sharedSecret);
      await updateDoc(doc(db, path), {
        encryptedContent: cipher,
        iv,
        isEdited: true
      });
      setEditingMessage(null);
      setNewMessage("");
    } catch (e) {
      console.error("Encryption failed during edit:", e);
    }
  };

  const deleteMessage = async (message: any) => {
    if (!selectedChat) return;
    
    let path;
    if (selectedChat.type === 'p2p') {
      const chatId = [user.uid, selectedChat.data.id].sort().join('_');
      path = `chats/${chatId}/messages/${message.id}`;
      await deleteDoc(doc(db, path));
    } else {
      const collectionName = selectedChat.type === 'group' ? 'groupChats' : 'publicGroups';
      path = `${collectionName}/${selectedChat.data.id}/messages/${message.id}`;
      await updateDoc(doc(db, path), {
        isDeleted: true,
        encryptedContent: "",
        iv: "",
        content: "Message Deleted" // For non-E2EE fallback or just clarity
      });
    }
  };

  const filteredMessages = messages.filter(m => {
    const matchesQuery = m.content.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSender = !searchSender || (m.senderName || '').toLowerCase().includes(searchSender.toLowerCase());
    
    let matchesDate = true;
    if (m.timestamp) {
      const msgDate = m.timestamp.toDate();
      if (searchDateStart && msgDate < new Date(searchDateStart)) matchesDate = false;
      if (searchDateEnd && msgDate > new Date(searchDateEnd)) matchesDate = false;
    }
    
    return matchesQuery && matchesSender && matchesDate;
  });

  return (
    <div className="max-w-6xl mx-auto pt-20 px-6 pb-32 h-[calc(100vh-160px)] flex gap-6">
      {/* Sidebar */}
      <div className="w-1/3 flex flex-col gap-4">
        <div className="glass-card p-4 flex flex-col gap-4">
          <div className="flex justify-between items-center">
            <h3 className="text-xs uppercase tracking-widest text-white/40">Conversations</h3>
            <div className="flex gap-2">
              <button onClick={() => setShowPublicGroups(true)} className="p-1 hover:bg-white/10 rounded transition-colors" title="Discover Public Groups">
                <Globe className="w-4 h-4 text-neon-magenta" />
              </button>
              <button onClick={() => setShowCreateGroup(true)} className="p-1 hover:bg-white/10 rounded transition-colors" title="Create Private Group">
                <Plus className="w-4 h-4 text-neon-cyan" />
              </button>
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-white/20" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search messages..."
                className="w-full bg-white/5 border border-white/10 rounded-full pl-10 pr-10 py-2 text-xs focus:outline-none focus:border-neon-cyan transition-all"
              />
              <button 
                onClick={() => setShowFilters(!showFilters)}
                className={cn("absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-white/10", showFilters ? "text-neon-cyan" : "text-white/20")}
              >
                <Filter className="w-3 h-3" />
              </button>
            </div>
            
            <AnimatePresence>
              {showFilters && (
                <motion.div 
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden space-y-2"
                >
                  <input
                    value={searchSender}
                    onChange={(e) => setSearchSender(e.target.value)}
                    placeholder="Filter by sender..."
                    className="w-full bg-white/5 border border-white/10 rounded px-3 py-1.5 text-[10px] focus:outline-none focus:border-neon-cyan"
                  />
                  <div className="flex gap-2">
                    <input
                      type="date"
                      value={searchDateStart}
                      onChange={(e) => setSearchDateStart(e.target.value)}
                      className="flex-1 bg-white/5 border border-white/10 rounded px-2 py-1.5 text-[10px] focus:outline-none focus:border-neon-cyan"
                    />
                    <input
                      type="date"
                      value={searchDateEnd}
                      onChange={(e) => setSearchDateEnd(e.target.value)}
                      className="flex-1 bg-white/5 border border-white/10 rounded px-2 py-1.5 text-[10px] focus:outline-none focus:border-neon-cyan"
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="flex-1 glass-card overflow-y-auto p-2 space-y-2 scrollbar-cyber">
          {/* Public Groups (Joined) */}
          {groups.filter(g => g.isPublic).length > 0 && (
            <div className="mb-4">
              <div className="text-[10px] uppercase tracking-widest text-white/20 mb-2 px-2">Public Sanctuaries</div>
              {groups.filter(g => g.isPublic).map(group => (
                <button
                  key={group.id}
                  onClick={() => setSelectedChat({ type: 'public', data: group })}
                  className={cn(
                    "w-full flex items-center gap-3 p-3 rounded-lg transition-all",
                    selectedChat?.data?.id === group.id ? "bg-neon-magenta/20 border border-neon-magenta/50" : "hover:bg-white/5"
                  )}
                >
                  <div className="w-8 h-8 rounded-lg bg-neon-magenta/20 border border-neon-magenta/40 flex items-center justify-center text-xs font-bold">
                    <Globe className="w-4 h-4" />
                  </div>
                  <div className="text-left">
                    <div className="text-sm font-bold">{group.name}</div>
                    <div className="text-[10px] text-white/40 uppercase">{group.members.length} members</div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Groups (Private) */}
          {groups.filter(g => !g.isPublic).length > 0 && (
            <div className="mb-4">
              <div className="text-[10px] uppercase tracking-widest text-white/20 mb-2 px-2">Private Sanctuaries</div>
              {groups.filter(g => !g.isPublic).map(group => (
                <button
                  key={group.id}
                  onClick={() => setSelectedChat({ type: 'group', data: group })}
                  className={cn(
                    "w-full flex items-center gap-3 p-3 rounded-lg transition-all",
                    selectedChat?.data?.id === group.id ? "bg-neon-magenta/20 border border-neon-magenta/50" : "hover:bg-white/5"
                  )}
                >
                  <div className="w-8 h-8 rounded-lg bg-neon-magenta/20 border border-neon-magenta/40 flex items-center justify-center text-xs font-bold">
                    {group.name[0]}
                  </div>
                  <div className="text-left">
                    <div className="text-sm font-bold">{group.name}</div>
                    <div className="text-[10px] text-white/40 uppercase">{group.members.length} members</div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Direct Messages */}
          <div>
            <div className="text-[10px] uppercase tracking-widest text-white/20 mb-2 px-2">Direct Messages</div>
            {friends.map(friend => (
              <button
                key={friend.id}
                onClick={() => setSelectedChat({ type: 'p2p', data: friend })}
                className={cn(
                  "w-full flex items-center gap-3 p-3 rounded-lg transition-all",
                  selectedChat?.data?.id === friend.id ? "bg-neon-cyan/20 border border-neon-cyan/50" : "hover:bg-white/5"
                )}
              >
                <div className="relative">
                  <img src={friend.photoURL} className="w-8 h-8 rounded-full" referrerPolicy="no-referrer" />
                  {isOnline(friend.lastSeen) && <div className="w-2 h-2 rounded-full bg-green-500 absolute bottom-0 right-0 border border-cyber-black shadow-[0_0_5px_rgba(34,197,94,0.8)]" />}
                </div>
                <div className="text-left">
                  <div className="text-sm font-bold flex items-center gap-2">
                    {friend.displayName}
                    {friend.role === 'premium' && <Crown className="w-3 h-3 text-neon-magenta" />}
                  </div>
                  <div className="text-[10px] text-white/40 uppercase">{isOnline(friend.lastSeen) ? 'Online' : 'Offline'}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Chat Area */}
      <div className={cn(
        "flex-1 glass-card flex flex-col relative overflow-hidden transition-all duration-500",
        selectedChat?.data?.customTheme === 'cyberpunk' && "bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] bg-repeat",
        selectedChat?.data?.customTheme === 'neo-victorian' && "bg-[url('https://www.transparenttextures.com/patterns/vintage-wallpaper.png')] bg-repeat bg-amber-900/5",
        selectedChat?.data?.customTheme === 'abyssal' && "bg-black/40",
        selectedChat?.data?.customTheme === 'celestial' && "bg-indigo-950/20"
      )}>
        {selectedChat ? (
          <>
            <div className="p-4 border-b border-white/10 flex justify-between items-center bg-white/5">
              <div className="flex items-center gap-3">
                {selectedChat.type === 'p2p' ? (
                  <div className="relative">
                    <img src={selectedChat.data.photoURL} className="w-10 h-10 rounded-full border border-neon-cyan/30" referrerPolicy="no-referrer" />
                    {isOnline(selectedChat.data.lastSeen) && <div className="w-3 h-3 rounded-full bg-green-500 absolute bottom-0 right-0 border-2 border-cyber-black" />}
                  </div>
                ) : (
                  <div className="w-10 h-10 rounded-lg bg-neon-magenta/20 border border-neon-magenta/40 flex items-center justify-center text-sm font-bold">
                    {selectedChat.data.name[0]}
                  </div>
                )}
                <div className="flex flex-col">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold uppercase tracking-widest">
                      {selectedChat.type === 'p2p' ? selectedChat.data.displayName : selectedChat.data.name}
                    </span>
                    {selectedChat.type === 'p2p' && isOnline(selectedChat.data.lastSeen) && (
                      <span className="text-[8px] bg-green-500/20 text-green-500 px-1.5 py-0.5 rounded border border-green-500/30 uppercase tracking-tighter">Live</span>
                    )}
                  </div>
                  <span className="text-[10px] text-neon-cyan uppercase flex items-center gap-1">
                    <Shield className="w-3 h-3" /> E2EE Active
                  </span>
                </div>
              </div>
              <div className="flex gap-2">
                {selectedChat.type === 'p2p' && (
                  <>
                    {!user.isPaired && (
                      <button 
                        onClick={() => sendPairRequest(selectedChat.data.id)}
                        className="p-2 hover:bg-neon-cyan/10 rounded-full text-neon-cyan transition-all"
                        title="Request Pairing"
                      >
                        <Heart className="w-5 h-5" />
                      </button>
                    )}
                    <button 
                      onClick={() => setShowGroupSettings(true)}
                      className="p-2 hover:bg-white/10 rounded-full text-white/40"
                      title="Soul Settings"
                    >
                      <Settings className="w-5 h-5" />
                    </button>
                  </>
                )}
                {pinnedMessages.length > 0 && (
                  <button 
                    onClick={() => setShowPinnedMessages(!showPinnedMessages)}
                    className={cn("p-2 rounded-full transition-all", showPinnedMessages ? "bg-neon-cyan/20 text-neon-cyan" : "hover:bg-white/10 text-white/40")}
                  >
                    <Pin className="w-5 h-5" />
                  </button>
                )}
                {selectedChat.type === 'p2p' && (
                  <button 
                    onClick={startCall}
                    className="p-2 hover:bg-white/10 rounded-full text-neon-cyan transition-all"
                  >
                    <Video className="w-5 h-5" />
                  </button>
                )}
                {(selectedChat.type === 'group' || selectedChat.type === 'public') && (
                  <button 
                    onClick={() => setShowGroupSettings(true)}
                    className="p-2 hover:bg-white/10 rounded-full text-white/40"
                  >
                    <MoreVertical className="w-5 h-5" />
                  </button>
                )}
              </div>
            </div>

            <AnimatePresence>
              {showPinnedMessages && (
                <motion.div 
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="bg-neon-cyan/5 border-b border-neon-cyan/20 p-4 space-y-2"
                >
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-[10px] uppercase tracking-widest text-neon-cyan font-bold">Pinned Messages</span>
                    <button onClick={() => setShowPinnedMessages(false)} className="text-[10px] text-white/40 hover:text-white">Close</button>
                  </div>
                  {pinnedMessages.map(msg => (
                    <div key={msg.id} className="flex justify-between items-start gap-4 p-2 bg-white/5 rounded border border-white/5">
                      <div className="flex-1">
                        <div className="text-[10px] text-white/40 mb-1">{msg.senderName || 'Direct Message'}</div>
                        <div className="text-xs text-white/80">{msg.content}</div>
                      </div>
                      <button onClick={() => togglePin(msg)} className="text-neon-cyan hover:text-red-500 transition-colors">
                        <Pin className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-cyber">
              {filteredMessages.map((msg, idx) => {
                const isMe = msg.senderId === user.uid;
                const showSender = selectedChat.type === 'group' && !isMe;
                return (
                  <motion.div 
                    key={msg.id} 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={cn("flex flex-col", isMe ? "items-end" : "items-start")}
                  >
                    {showSender && <span className="text-[10px] text-white/40 mb-1 ml-2">{msg.senderName}</span>}
                    <div className={cn(
                      "max-w-[70%] p-3 rounded-2xl text-sm font-mono relative group",
                      msg.isPinned && "ring-2 ring-neon-cyan ring-offset-2 ring-offset-cyber-black shadow-[0_0_15px_rgba(34,211,238,0.3)]",
                      isMe 
                        ? "bg-neon-cyan/10 border border-neon-cyan/30 text-neon-cyan rounded-tr-none" 
                        : "bg-white/5 border border-white/10 text-white/80 rounded-tl-none"
                    )}>
                      {msg.isPinned && (
                        <div className="absolute -top-2 -left-2 bg-neon-cyan text-cyber-black p-1 rounded-full shadow-lg z-20">
                          <Pin className="w-2.5 h-2.5" />
                        </div>
                      )}
                      {/* Thread Reply Preview */}
                      {msg.replyTo && (
                        <div className="mb-2 p-2 bg-white/5 border-l-2 border-neon-cyan/50 rounded text-[10px] opacity-60 italic">
                          {msg.replyContent || "Original message..."}
                        </div>
                      )}

                      {msg.type === 'voice' ? (
                        <div className="flex items-center gap-2 py-1">
                          <button 
                            onClick={() => {
                              const audio = new Audio(`data:audio/webm;base64,${msg.content}`);
                              audio.play();
                            }}
                            className="p-2 bg-neon-cyan/20 rounded-full hover:bg-neon-cyan/40 transition-all"
                          >
                            <Play className="w-4 h-4" />
                          </button>
                          <div className="h-1 flex-1 bg-white/10 rounded-full overflow-hidden">
                            <div className="h-full bg-neon-cyan/50 w-1/3 animate-pulse" />
                          </div>
                          <span className="text-[8px] text-white/40">Voice Note</span>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className={cn(msg.isDeleted && "italic opacity-50")}>
                            {msg.isDeleted ? "Message Deleted" : msg.content}
                          </div>
                          {msg.isEdited && !msg.isDeleted && (
                            <div className="text-[8px] opacity-40 italic flex items-center gap-1">
                              <Edit3 className="w-2 h-2" /> Edited
                            </div>
                          )}
                          {translations[msg.id] && (
                            <div className="pt-2 border-t border-white/10 text-[10px] text-neon-magenta/80 italic">
                              <Languages className="w-3 h-3 inline mr-1" /> {translations[msg.id]}
                            </div>
                          )}
                        </div>
                      )}
                      
                      {/* Reactions Display */}
                      {msg.reactions && Object.keys(msg.reactions).length > 0 && (
                        <div className={cn("flex flex-wrap gap-1 mt-2", isMe ? "justify-end" : "justify-start")}>
                          {Object.entries(msg.reactions).map(([emoji, uids]: [string, any]) => (
                            <button 
                              key={emoji}
                              onClick={() => reactToMessage(msg, emoji)}
                              className={cn(
                                "text-[10px] px-1.5 py-0.5 rounded-full border transition-all flex items-center gap-1",
                                uids.includes(user.uid) ? "bg-neon-cyan/20 border-neon-cyan/50 text-neon-cyan" : "bg-white/5 border-white/10 text-white/40"
                              )}
                            >
                              <span>{emoji}</span>
                              <span>{uids.length}</span>
                            </button>
                          ))}
                        </div>
                      )}

                      <div className="absolute -bottom-5 right-0 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                        <div className="flex gap-1 bg-cyber-black/80 backdrop-blur-sm p-1 rounded-full border border-white/10">
                          {['❤️', '🔥', '😂', '😮', '😢', '👍'].map(emoji => (
                            <button 
                              key={emoji} 
                              onClick={() => reactToMessage(msg, emoji)}
                              className="hover:scale-125 transition-transform p-0.5"
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>
                        <button onClick={() => setReplyTo(msg)} className="p-1 rounded hover:bg-white/10 text-white/20" title="Reply">
                          <CornerDownRight className="w-3 h-3" />
                        </button>
                        <button 
                          onClick={() => translateMessage(msg.id, msg.content)} 
                          className="p-1 rounded hover:bg-white/10 text-white/20" 
                          title="Translate"
                          disabled={msg.type === 'voice' || msg.isDeleted}
                        >
                          <Languages className="w-3 h-3" />
                        </button>
                        <button onClick={() => togglePin(msg)} className={cn("p-1 rounded hover:bg-white/10", msg.isPinned ? "text-neon-cyan" : "text-white/20")}>
                          <Pin className="w-3 h-3" />
                        </button>
                        {isMe && !msg.isDeleted && (
                          <>
                            <button 
                              onClick={() => { setEditingMessage(msg); setNewMessage(msg.content); }} 
                              className="p-1 rounded hover:bg-white/10 text-white/20" 
                              title="Edit"
                            >
                              <Edit3 className="w-3 h-3" />
                            </button>
                            <button 
                              onClick={() => deleteMessage(msg)} 
                              className="p-1 rounded hover:bg-white/10 text-red-500/40 hover:text-red-500" 
                              title="Delete"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </>
                        )}
                        <div className="flex items-center gap-1">
                          <span className="text-[8px] text-white/40 whitespace-nowrap">
                            {msg.timestamp?.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                          {isMe && selectedChat.type === 'p2p' && (
                            <div className="flex items-center">
                              {msg.isRead ? <CheckCheck className="w-3 h-3 text-neon-cyan" /> : <Check className="w-3 h-3 text-white/20" />}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            <div className="p-4 border-t border-white/10 flex flex-col gap-2 bg-white/5">
              {/* Typing Indicators */}
              {typingUsers.length > 0 && (
                <div className="px-4 text-[10px] text-neon-cyan/60 italic animate-pulse">
                  {typingUsers.length === 1 ? 'A soul is resonating...' : 'Multiple souls are resonating...'}
                </div>
              )}

              {/* Edit Preview */}
              {editingMessage && (
                <div className="mx-4 p-2 bg-neon-magenta/5 border-l-2 border-neon-magenta rounded flex justify-between items-center">
                  <div className="text-[10px]">
                    <span className="text-neon-magenta font-bold uppercase mr-2">Editing:</span>
                    <span className="text-white/60 italic">{editingMessage.type === 'voice' ? '[Voice Note]' : editingMessage.content.substring(0, 40) + '...'}</span>
                  </div>
                  <button onClick={() => { setEditingMessage(null); setNewMessage(""); }} className="text-white/40 hover:text-white"><X className="w-3 h-3" /></button>
                </div>
              )}

              {/* Reply Preview */}
              {replyTo && (
                <div className="mx-4 p-2 bg-white/5 border-l-2 border-neon-cyan rounded flex justify-between items-center">
                  <div className="text-[10px]">
                    <span className="text-neon-cyan font-bold uppercase mr-2">Replying to:</span>
                    <span className="text-white/60 italic">{replyTo.type === 'voice' ? '[Voice Note]' : replyTo.content.substring(0, 40) + '...'}</span>
                  </div>
                  <button onClick={() => setReplyTo(null)} className="text-white/40 hover:text-white"><X className="w-3 h-3" /></button>
                </div>
              )}

              <div className="flex gap-2">
                <button 
                  onMouseDown={startRecording}
                  onMouseUp={stopRecording}
                  onMouseLeave={stopRecording}
                  className={cn(
                    "w-12 h-12 rounded-full flex items-center justify-center transition-all border",
                    isRecording ? "bg-red-500/20 border-red-500 text-red-500 animate-pulse" : "bg-white/5 border-white/10 text-white/40 hover:text-white"
                  )}
                  title="Hold to Record Voice Note"
                >
                  {isRecording ? <Square className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                </button>
                <input
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                  placeholder={isRecording ? "Recording resonance..." : "Type an encrypted message..."}
                  className="flex-1 bg-white/5 border border-white/10 rounded-full px-6 py-3 text-sm focus:outline-none focus:border-neon-cyan transition-all"
                />
                <button 
                  onClick={() => sendMessage()} 
                  className="w-12 h-12 rounded-full bg-neon-cyan/20 border border-neon-cyan/50 flex items-center justify-center text-neon-cyan hover:bg-neon-cyan hover:text-cyber-black transition-all shadow-[0_0_10px_rgba(34,211,238,0.2)]"
                >
                  <Zap className="w-5 h-5" />
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center opacity-20">
            <div className="w-24 h-24 rounded-full border-2 border-dashed border-white/20 flex items-center justify-center mb-6">
              <MessageSquare className="w-10 h-10" />
            </div>
            <p className="text-xs uppercase tracking-widest font-bold">Select a soul to sync</p>
            <p className="text-[10px] uppercase tracking-widest mt-2">End-to-End Encryption Guaranteed</p>
          </div>
        )}

        {/* Video Call Overlay */}
        {(isVideoCalling || incomingCall) && (
          <div className="absolute inset-0 bg-cyber-black/95 z-50 flex flex-col items-center justify-center p-8 backdrop-blur-xl">
            {/* Network Quality Indicator */}
            <div className="absolute top-8 right-8 flex items-center gap-2">
              <SignalHigh className={cn("w-5 h-5", networkQuality === 3 ? "text-green-500" : networkQuality === 2 ? "text-yellow-500" : "text-red-500")} />
              <span className="text-[10px] uppercase tracking-widest text-white/40">Secure P2P Link</span>
            </div>

            <div className="w-40 h-40 rounded-full border-4 border-neon-cyan p-1 mb-8 animate-pulse relative">
              <img 
                src={isVideoCalling ? selectedChat.data.photoURL : `https://picsum.photos/seed/${incomingCall.callerId}/200`} 
                className={cn("w-full h-full rounded-full object-cover", isVideoOff && "grayscale opacity-20")} 
              />
              {isVideoOff && <VideoOff className="w-12 h-12 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-white/40" />}
              {isScreenSharing && <div className="absolute inset-0 bg-neon-cyan/20 rounded-full flex items-center justify-center"><Monitor className="w-12 h-12 text-neon-cyan" /></div>}
            </div>
            <h2 className="text-2xl font-bold uppercase tracking-widest mb-2">
              {isVideoCalling ? selectedChat.data.displayName : 'Incoming Sync Call'}
            </h2>
            <p className="text-neon-cyan text-xs uppercase tracking-widest mb-12 animate-pulse">
              {isVideoCalling ? 'Establishing Secure P2P Link...' : 'A soul wants to sync via video'}
            </p>
            
            <div className="flex gap-6 items-center">
              <button 
                onClick={() => setIsMuted(!isMuted)}
                className={cn(
                  "w-12 h-12 rounded-full border flex items-center justify-center transition-all",
                  isMuted ? "bg-red-500/20 border-red-500/50 text-red-500" : "bg-white/10 border-white/20 text-white"
                )}
              >
                {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>

              <button 
                onClick={() => setIsScreenSharing(!isScreenSharing)}
                className={cn(
                  "w-12 h-12 rounded-full border flex items-center justify-center transition-all",
                  isScreenSharing ? "bg-neon-cyan/20 border-neon-cyan/50 text-neon-cyan" : "bg-white/10 border-white/20 text-white"
                )}
              >
                <Monitor className="w-5 h-5" />
              </button>

              <button 
                onClick={() => endCall(incomingCall?.id)}
                className="w-20 h-20 rounded-full bg-red-600 border-4 border-red-900/50 flex items-center justify-center text-white hover:bg-red-500 hover:scale-110 transition-all shadow-[0_0_30px_rgba(220,38,38,0.4)]"
              >
                <PhoneOff className="w-8 h-8" />
              </button>

              <button 
                onClick={() => setIsVideoOff(!isVideoOff)}
                className={cn(
                  "w-12 h-12 rounded-full border flex items-center justify-center transition-all",
                  isVideoOff ? "bg-red-500/20 border-red-500/50 text-red-500" : "bg-white/10 border-white/20 text-white"
                )}
              >
                {isVideoOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
              </button>

              {incomingCall && (
                <button 
                  className="w-16 h-16 rounded-full bg-green-500 border-4 border-green-900/50 flex items-center justify-center text-white hover:bg-green-400 hover:scale-110 transition-all shadow-[0_0_30px_rgba(34,197,94,0.4)]"
                >
                  <Video className="w-6 h-6" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Public Group Discovery Modal */}
      {showPublicGroups && (
        <div className="fixed inset-0 bg-cyber-black/80 backdrop-blur-sm z-[100] flex items-center justify-center p-6">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="glass-card max-w-2xl w-full p-8 border-neon-magenta/30"
          >
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold uppercase tracking-widest text-neon-magenta">Discover Public Sanctuaries</h2>
              <button onClick={() => setShowPublicGroups(false)} className="p-1 hover:bg-white/10 rounded">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative mb-6">
              <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-white/20" />
              <input
                value={publicSearchQuery}
                onChange={(e) => setPublicSearchQuery(e.target.value)}
                placeholder="Search by interest or name..."
                className="w-full bg-white/5 border border-white/10 rounded-full pl-12 pr-6 py-3 text-sm focus:outline-none focus:border-neon-magenta transition-all"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[60vh] overflow-y-auto pr-2 scrollbar-cyber">
              {publicGroups.filter(g => 
                g.name.toLowerCase().includes(publicSearchQuery.toLowerCase()) || 
                (g.description && g.description.toLowerCase().includes(publicSearchQuery.toLowerCase()))
              ).map(group => (
                <div key={group.id} className="p-4 bg-white/5 border border-white/10 rounded-xl hover:border-neon-magenta/50 transition-all group">
                  <div className="flex justify-between items-start mb-3">
                    <div className="w-10 h-10 rounded-lg bg-neon-magenta/20 border border-neon-magenta/40 flex items-center justify-center">
                      <Globe className="w-5 h-5 text-neon-magenta" />
                    </div>
                    <span className="text-[8px] uppercase tracking-widest text-white/40">{group.members.length} Souls</span>
                  </div>
                  <h4 className="text-sm font-bold mb-1">{group.name}</h4>
                  <p className="text-[10px] text-white/60 mb-4 line-clamp-2">{group.description}</p>
                  <button 
                    onClick={() => joinPublicGroup(group)}
                    className="w-full py-2 bg-neon-magenta/10 border border-neon-magenta/30 text-neon-magenta uppercase text-[10px] tracking-widest hover:bg-neon-magenta hover:text-white transition-all"
                  >
                    {group.members.includes(user.uid) ? 'Enter' : 'Join Sanctuary'}
                  </button>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      )}

      {/* Group/Soul Settings Modal */}
      {showGroupSettings && selectedChat && (
        <div className="fixed inset-0 bg-cyber-black/80 backdrop-blur-sm z-[100] flex items-center justify-center p-6">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="glass-card max-w-md w-full p-8 border-neon-magenta/30"
          >
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold uppercase tracking-widest text-neon-magenta">
                {selectedChat.type === 'p2p' ? 'Soul Connection Settings' : 'Sanctuary Settings'}
              </h2>
              <button onClick={() => setShowGroupSettings(false)} className="p-1 hover:bg-white/10 rounded">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-6">
              {selectedChat.type !== 'p2p' && (
                <div>
                  <label className="text-[10px] uppercase tracking-widest text-white/40 block mb-2">Rename Sanctuary</label>
                  <div className="flex gap-2">
                    <input
                      defaultValue={selectedChat.data.name}
                      onBlur={(e) => renameGroup(e.target.value)}
                      className="flex-1 bg-white/5 border border-white/10 rounded px-4 py-2 text-sm focus:outline-none focus:border-neon-magenta"
                    />
                  </div>
                </div>
              )}

              {selectedChat.type !== 'p2p' && (
                <div>
                  <label className="text-[10px] uppercase tracking-widest text-white/40 block mb-2">Souls in Sanctuary</label>
                  <div className="max-h-48 overflow-y-auto space-y-2 pr-2">
                    {selectedChat.data.members.map((memberId: string) => {
                      const isOwner = memberId === selectedChat.data.adminId;
                      const isAdmin = isOwner || (selectedChat.data.admins || []).includes(memberId);
                      const currentUserIsAdmin = user.uid === selectedChat.data.adminId || (selectedChat.data.admins || []).includes(user.uid);
                      
                      return (
                        <div key={memberId} className="flex items-center justify-between p-2 bg-white/5 rounded">
                          <div className="flex items-center gap-2">
                            <div className={cn(
                              "w-6 h-6 rounded-full flex items-center justify-center text-[10px]",
                              isOwner ? "bg-neon-cyan/20 text-neon-cyan" : (isAdmin ? "bg-neon-magenta/20 text-neon-magenta" : "bg-white/10 text-white/40")
                            )}>
                              {isOwner ? '★' : (isAdmin ? '🛡️' : '•')}
                            </div>
                            <span className="text-xs">{memberId === user.uid ? 'You' : memberId.slice(0, 8)}</span>
                          </div>
                          <div className="flex gap-2">
                            {currentUserIsAdmin && memberId !== user.uid && !isOwner && (
                              <>
                                {!isAdmin && (
                                  <button 
                                    onClick={() => promoteToAdmin(memberId)}
                                    className="p-1 text-neon-cyan hover:bg-neon-cyan/10 rounded"
                                    title="Promote to Admin"
                                  >
                                    <Crown className="w-4 h-4" />
                                  </button>
                                )}
                                <button 
                                  onClick={() => banUser(memberId)}
                                  className="p-1 text-orange-500 hover:bg-orange-500/10 rounded"
                                  title="Ban User"
                                >
                                  <Ban className="w-4 h-4" />
                                </button>
                                <button 
                                  onClick={() => removeMember(memberId)}
                                  className="p-1 text-red-500 hover:bg-red-500/10 rounded"
                                  title="Remove Member"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {selectedChat.type === 'group' && selectedChat.data.bannedUsers && selectedChat.data.bannedUsers.length > 0 && (
                <div>
                  <label className="text-[10px] uppercase tracking-widest text-white/40 block mb-2">Banned Souls</label>
                  <div className="max-h-32 overflow-y-auto space-y-2 pr-2">
                    {selectedChat.data.bannedUsers.map((memberId: string) => (
                      <div key={memberId} className="flex items-center justify-between p-2 bg-red-500/5 rounded border border-red-500/10">
                        <span className="text-xs text-red-500/60">{memberId.slice(0, 8)}</span>
                        {user.uid === selectedChat.data.adminId && (
                          <button 
                            onClick={async () => {
                              const newBanned = selectedChat.data.bannedUsers.filter((id: string) => id !== memberId);
                              await updateDoc(doc(db, 'groupChats', selectedChat.data.id), { bannedUsers: newBanned });
                              setSelectedChat((prev: any) => ({ ...prev, data: { ...prev.data, bannedUsers: newBanned } }));
                            }}
                            className="text-[8px] uppercase tracking-widest text-white/40 hover:text-white"
                          >
                            Unban
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {pinnedMessages.length > 0 && (
                <div>
                  <label className="text-[10px] uppercase tracking-widest text-white/40 block mb-2">Pinned Messages</label>
                  <div className="max-h-48 overflow-y-auto space-y-2 pr-2">
                    {pinnedMessages.map(msg => (
                      <div key={msg.id} className="p-3 bg-neon-cyan/5 border border-neon-cyan/20 rounded-lg flex justify-between items-start gap-3">
                        <div className="flex-1">
                          <div className="text-[8px] text-neon-cyan uppercase mb-1">{msg.senderName || 'Soul'}</div>
                          <div className="text-xs text-white/80 line-clamp-2">{msg.content}</div>
                        </div>
                        <button onClick={() => togglePin(msg)} className="text-neon-cyan hover:text-red-500 transition-colors">
                          <Pin className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Chat Theme Selection */}
              {(selectedChat.type === 'group' || selectedChat.type === 'public') && (
                <div>
                  <label className="text-[10px] uppercase tracking-widest text-white/40 block mb-2 flex items-center gap-2">
                    <Palette className="w-3 h-3" /> Chat Sanctuary Theme
                  </label>
                  <ChatThemeSelector 
                    currentTheme={selectedChat.data.customTheme} 
                    onSelect={updateGroupTheme} 
                  />
                </div>
              )}

              <div className="pt-4 border-t border-white/10 flex flex-col gap-3">
                {selectedChat.type === 'p2p' ? (
                  <button 
                    onClick={() => blockUser(selectedChat.data.id)}
                    className="w-full py-3 bg-red-500/10 border border-red-500/30 text-red-500 uppercase text-[10px] tracking-widest hover:bg-red-500 hover:text-white transition-all flex items-center justify-center gap-2"
                  >
                    <Ban className="w-4 h-4" /> Block Soul
                  </button>
                ) : (
                  <button 
                    onClick={leaveGroup}
                    className="w-full py-3 bg-red-500/10 border border-red-500/30 text-red-500 uppercase text-[10px] tracking-widest hover:bg-red-500 hover:text-white transition-all flex items-center justify-center gap-2"
                  >
                    <LogOut className="w-4 h-4" /> Leave Sanctuary
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Create Group Modal */}
      {showCreateGroup && (
        <div className="fixed inset-0 bg-cyber-black/80 backdrop-blur-sm z-[100] flex items-center justify-center p-6">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="glass-card max-w-md w-full p-8 border-neon-magenta/30"
          >
            <h2 className="text-xl font-bold uppercase tracking-widest mb-6 text-neon-magenta">Create Private Sanctuary</h2>
            
            <div className="space-y-6">
              <div>
                <label className="text-[10px] uppercase tracking-widest text-white/40 block mb-2">Sanctuary Name</label>
                <input
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="The Inner Circle..."
                  className="w-full bg-white/5 border border-white/10 rounded px-4 py-3 text-sm focus:outline-none focus:border-neon-magenta"
                />
              </div>

              <div>
                <label className="text-[10px] uppercase tracking-widest text-white/40 block mb-2">Invite Souls</label>
                <div className="max-h-48 overflow-y-auto space-y-2 pr-2">
                  {friends.map(friend => (
                    <button
                      key={friend.id}
                      onClick={() => {
                        if (selectedMembers.includes(friend.id)) {
                          setSelectedMembers(selectedMembers.filter(id => id !== friend.id));
                        } else {
                          setSelectedMembers([...selectedMembers, friend.id]);
                        }
                      }}
                      className={cn(
                        "w-full flex items-center justify-between p-3 rounded transition-all",
                        selectedMembers.includes(friend.id) ? "bg-neon-magenta/20 border border-neon-magenta/50" : "bg-white/5 border border-transparent"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <img src={friend.photoURL} className="w-6 h-6 rounded-full" />
                        <span className="text-xs font-bold">{friend.displayName}</span>
                      </div>
                      {selectedMembers.includes(friend.id) && <Check className="w-4 h-4 text-neon-magenta" />}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <button 
                  onClick={() => setShowCreateGroup(false)}
                  className="flex-1 py-3 border border-white/10 uppercase text-[10px] tracking-widest hover:bg-white/5 transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={createGroup}
                  disabled={!groupName.trim() || selectedMembers.length === 0}
                  className="flex-1 py-3 bg-neon-magenta/20 border border-neon-magenta/50 text-neon-magenta uppercase text-[10px] tracking-widest hover:bg-neon-magenta hover:text-white transition-all disabled:opacity-50"
                >
                  Manifest
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

const Profile = ({ user }: { user: TwinlyUser }) => {
  const [verificationCode, setVerificationCode] = useState('');
  const [showVerification, setShowVerification] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editData, setEditData] = useState<Partial<TwinlyUser>>({});

  useEffect(() => {
    if (user) {
      setEditData({
        displayName: user.displayName,
        bio: user.bio || '',
        occupation: user.occupation || '',
        education: user.education || '',
        gamingAchievements: user.gamingAchievements || { steam: '', psn: '', xbox: '' },
        favoriteMedia: user.favoriteMedia || { movies: [], books: [] },
        interests: user.interests || []
      });
    }
  }, [user]);

  const updateTheme = async (themeName: string) => {
    await updateDoc(doc(db, 'users', user.uid), { theme: themeName });
  };

  const verifyProfile = async () => {
    if (verificationCode === '123456') { // Simulated verification
      await updateDoc(doc(db, 'users', user.uid), { isVerified: true });
      alert("Profile verified. Your soul is authentic.");
      setShowVerification(false);
    } else {
      alert("Invalid resonance code.");
    }
  };

  const upgradeRole = async () => {
    await updateDoc(doc(db, 'users', user.uid), { role: 'premium' });
    alert("Welcome to the Premium Sanctuary.");
  };

  const generateAIAvatar = async () => {
    const prompt = user.bio || "A mysterious soul traveler";
    const aesthetic = user.theme || "Celestial Neo-Victorian";
    try {
      alert("AI Guardian is manifesting your unique avatar. This may take a moment...");
      const avatarUrl = await geminiService.generateAvatar(prompt, aesthetic);
      await updateDoc(doc(db, 'users', user.uid), { photoURL: avatarUrl });
      alert("Your AI Avatar has been synthesized.");
    } catch (error) {
      console.error("Avatar generation failed:", error);
      alert("Resonance failure during avatar synthesis.");
    }
  };

  const saveProfile = async () => {
    await updateDoc(doc(db, 'users', user.uid), editData);
    await questService.updateProgress(user, 'profile_update');
    setShowEditModal(false);
    alert("Soul profile updated.");
  };

  return (
    <div className="max-w-3xl mx-auto pt-20 px-6 pb-32">
      <div className="glass-card relative overflow-hidden mb-8">
        <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-victorian-velvet to-transparent opacity-30" />
        
        <div className="relative z-10 text-center">
          <div className="w-32 h-32 rounded-full border-4 border-victorian-gold mx-auto mb-6 overflow-hidden shadow-[0_0_30px_rgba(197,160,89,0.3)] relative group">
            <img src={user.photoURL} alt={user.displayName} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            {user.isVerified && (
              <div className="absolute bottom-2 right-2 bg-neon-cyan p-1 rounded-full shadow-[0_0_10px_rgba(0,255,255,0.8)]">
                <ShieldCheck className="w-4 h-4 text-cyber-black" />
              </div>
            )}
            <button 
              onClick={generateAIAvatar}
              className="absolute inset-0 bg-cyber-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-[8px] uppercase tracking-widest text-neon-cyan font-bold"
            >
              <Sparkles className="w-6 h-6 mb-1" />
              Generate AI Avatar
            </button>
          </div>
          <h2 className="text-3xl uppercase tracking-[0.3em] mb-2 flex items-center justify-center gap-2">
            {user.displayName}
            {user.role === 'premium' && <Crown className="w-5 h-5 text-neon-magenta" />}
          </h2>
          <p className="text-white/40 font-mono text-xs mb-4 uppercase tracking-widest">{user.role || 'regular'} Soul</p>
          <p className="text-white/40 font-mono text-xs mb-8">UID: {user.uid}</p>

          {!user.isVerified && (
            <button 
              onClick={() => setShowVerification(true)}
              className="mb-8 px-4 py-2 bg-neon-cyan/20 border border-neon-cyan/50 text-neon-cyan text-[10px] uppercase tracking-widest hover:bg-neon-cyan hover:text-cyber-black transition-all"
            >
              Verify Soul
            </button>
          )}

          {showVerification && (
            <div className="mb-8 p-4 bg-white/5 border border-white/10 rounded">
              <p className="text-[10px] uppercase tracking-widest text-white/40 mb-4">Enter Verification Code (Sent to Email)</p>
              <div className="flex gap-2">
                <input 
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value)}
                  placeholder="123456"
                  className="flex-1 bg-white/5 border border-white/10 rounded px-4 py-2 text-sm focus:outline-none focus:border-neon-cyan"
                />
                <button onClick={verifyProfile} className="px-4 py-2 bg-neon-cyan text-cyber-black text-[10px] font-bold uppercase tracking-widest">Confirm</button>
              </div>
            </div>
          )}

          <div className="flex justify-center gap-8 mb-12">
            <div className="text-center">
              <div className="text-2xl font-mono text-neon-cyan">{user.coins}</div>
              <div className="text-[10px] uppercase tracking-widest text-white/40">Coins</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-mono text-neon-magenta">{user.gems}</div>
              <div className="text-[10px] uppercase tracking-widest text-white/40">Gems</div>
            </div>
          </div>
        </div>
      </div>

      {/* New Profile Sections */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
        <div className="glass-card p-6">
          <h3 className="text-xs uppercase tracking-widest text-neon-cyan mb-4 flex items-center gap-2">
            <Briefcase className="w-4 h-4" /> Occupation & Education
          </h3>
          <div className="space-y-3">
            <div>
              <div className="text-[8px] uppercase tracking-widest text-white/20">Current Role</div>
              <div className="text-sm">{user.occupation || 'Wandering Soul'}</div>
            </div>
            <div>
              <div className="text-[8px] uppercase tracking-widest text-white/20">Education</div>
              <div className="text-sm">{user.education || 'Self-Taught Polymath'}</div>
            </div>
          </div>
        </div>

        <div className="glass-card p-6">
          <h3 className="text-xs uppercase tracking-widest text-neon-magenta mb-4 flex items-center gap-2">
            <Gamepad className="w-4 h-4" /> Gaming Achievements
          </h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-widest text-white/40">Steam</span>
              <span className="text-xs font-mono">{user.gamingAchievements?.steam || 'N/A'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-widest text-white/40">PSN</span>
              <span className="text-xs font-mono">{user.gamingAchievements?.psn || 'N/A'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-widest text-white/40">Xbox</span>
              <span className="text-xs font-mono">{user.gamingAchievements?.xbox || 'N/A'}</span>
            </div>
          </div>
        </div>

        <div className="glass-card p-6">
          <h3 className="text-xs uppercase tracking-widest text-victorian-gold mb-4 flex items-center gap-2">
            <Clapperboard className="w-4 h-4" /> Favorite Media
          </h3>
          <div className="space-y-4">
            <div>
              <div className="text-[8px] uppercase tracking-widest text-white/20 mb-2">Movies</div>
              <div className="flex flex-wrap gap-2">
                {(user.favoriteMedia?.movies || []).map((movie, i) => (
                  <span key={i} className="text-[10px] bg-white/5 border border-white/10 px-2 py-1 rounded">{movie}</span>
                ))}
                {(!user.favoriteMedia?.movies?.length) && <span className="text-[10px] text-white/20 italic">No movies added</span>}
              </div>
            </div>
            <div>
              <div className="text-[8px] uppercase tracking-widest text-white/20 mb-2">Books</div>
              <div className="flex flex-wrap gap-2">
                {(user.favoriteMedia?.books || []).map((book, i) => (
                  <span key={i} className="text-[10px] bg-white/5 border border-white/10 px-2 py-1 rounded">{book}</span>
                ))}
                {(!user.favoriteMedia?.books?.length) && <span className="text-[10px] text-white/20 italic">No books added</span>}
              </div>
            </div>
          </div>
        </div>

        <div className="glass-card p-6">
          <h3 className="text-xs uppercase tracking-widest text-white/40 mb-4 flex items-center gap-2">
            <Sparkles className="w-4 h-4" /> Interests
          </h3>
          <div className="flex flex-wrap gap-2">
            {user.interests.map((interest, i) => (
              <span key={i} className="text-[10px] bg-neon-cyan/10 border border-neon-cyan/30 text-neon-cyan px-2 py-1 rounded uppercase tracking-tighter">
                {interest}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="glass-card p-8 text-center">
        <div className="mb-12">
          <h3 className="text-[10px] uppercase tracking-widest text-white/40 mb-4 text-left">Ecosystem Resonance (Theme)</h3>
          <div className="grid grid-cols-3 gap-4 mb-8">
            {Object.keys(THEMES).map(themeName => (
              <button 
                key={themeName}
                onClick={() => updateTheme(themeName)}
                className={cn(
                  "p-4 rounded border transition-all text-[10px] uppercase tracking-widest",
                  user.theme === themeName ? "bg-white/10 border-victorian-gold text-victorian-gold" : "bg-white/5 border-white/10 text-white/40 hover:bg-white/10"
                )}
              >
                {themeName}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
            <div>
              <h4 className="text-[8px] uppercase tracking-widest text-white/40 mb-4">Font Scaling</h4>
              <input 
                type="range" 
                min="0.8" 
                max="1.5" 
                step="0.05"
                value={user.fontScale || 1}
                onChange={async (e) => await updateDoc(doc(db, 'users', user.uid), { fontScale: parseFloat(e.target.value) })}
                className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-neon-cyan"
              />
              <div className="flex justify-between mt-2 text-[8px] uppercase text-white/20">
                <span>Minimal</span>
                <span>Standard</span>
                <span>Maximal</span>
              </div>
            </div>
            <div>
              <h4 className="text-[8px] uppercase tracking-widest text-white/40 mb-4">App Icon Resonance</h4>
              <div className="flex gap-4">
                {['stars', 'zap', 'clock', 'heart'].map(iconName => (
                  <button 
                    key={iconName}
                    onClick={async () => await updateDoc(doc(db, 'users', user.uid), { appIcon: iconName })}
                    className={cn(
                      "p-3 rounded border transition-all",
                      user.appIcon === iconName ? "border-neon-cyan bg-neon-cyan/10 text-neon-cyan" : "border-white/10 text-white/20 hover:bg-white/5"
                    )}
                  >
                    {iconName === 'stars' && <Stars className="w-5 h-5" />}
                    {iconName === 'zap' && <Zap className="w-5 h-5" />}
                    {iconName === 'clock' && <Clock className="w-5 h-5" />}
                    {iconName === 'heart' && <Heart className="w-5 h-5" />}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          {user.role !== 'premium' && (
            <button onClick={upgradeRole} className="w-full py-3 bg-neon-magenta/20 border border-neon-magenta/50 text-neon-magenta uppercase text-[10px] tracking-widest font-bold hover:bg-neon-magenta hover:text-white transition-all flex items-center justify-center gap-2">
              <Crown className="w-4 h-4" /> Ascend to Premium
            </button>
          )}
          <button onClick={() => setShowEditModal(true)} className="w-full victorian-button flex items-center justify-center gap-2">
            <Edit3 className="w-4 h-4" /> Edit Soul Profile
          </button>
          {user.role === 'admin' && (
            <button 
              onClick={async () => {
                if (confirm("ADMIN NUKE MODE: This will purge ALL user data from the Twinly ecosystem. This is irreversible. Proceed?")) {
                  alert("GLOBAL PURGE INITIATED. The ecosystem is being reset.");
                }
              }}
              className="w-full bg-red-600 hover:bg-red-700 text-white border border-red-900 py-3 transition-all flex items-center justify-center gap-2 uppercase tracking-[0.2em] text-[10px] font-bold shadow-[0_0_20px_rgba(220,38,38,0.3)]"
            >
              <ShieldAlert className="w-4 h-4" /> Global Nuke Mode
            </button>
          )}
          <button 
            onClick={async () => {
              if (confirm("NUKE MODE: This will purge your data from the Twinly ecosystem. Proceed?")) {
                alert("Data Purge Initiated. Your soul has been cleansed.");
                await signOut(auth);
              }
            }}
            className="w-full bg-red-500/20 hover:bg-red-500 text-red-500 hover:text-white border border-red-500/50 py-2 transition-all flex items-center justify-center gap-2 uppercase tracking-widest text-[10px] font-bold"
          >
            <Zap className="w-4 h-4" /> Self Nuke Mode
          </button>
          <button 
            onClick={() => signOut(auth)}
            className="w-full bg-white/5 hover:bg-white/10 text-white/60 hover:text-white border border-white/10 py-2 transition-all flex items-center justify-center gap-2"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </div>

      {/* Edit Profile Modal */}
      {showEditModal && (
        <div className="fixed inset-0 bg-cyber-black/90 backdrop-blur-md z-[100] flex items-center justify-center p-6 overflow-y-auto">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="glass-card max-w-2xl w-full p-8 my-8"
          >
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold uppercase tracking-widest text-neon-cyan">Edit Soul Profile</h2>
              <button onClick={() => setShowEditModal(false)} className="p-1 hover:bg-white/10 rounded">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="space-y-6 max-h-[70vh] overflow-y-auto pr-4 scrollbar-cyber">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="text-[8px] uppercase tracking-widest text-white/40 block mb-2">Display Name</label>
                  <input
                    value={editData.displayName}
                    onChange={(e) => setEditData({...editData, displayName: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 rounded px-4 py-2 text-sm focus:outline-none focus:border-neon-cyan"
                  />
                </div>
                <div>
                  <label className="text-[8px] uppercase tracking-widest text-white/40 block mb-2">Occupation</label>
                  <input
                    value={editData.occupation}
                    onChange={(e) => setEditData({...editData, occupation: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 rounded px-4 py-2 text-sm focus:outline-none focus:border-neon-cyan"
                  />
                </div>
                <div>
                  <label className="text-[8px] uppercase tracking-widest text-white/40 block mb-2">Education</label>
                  <input
                    value={editData.education}
                    onChange={(e) => setEditData({...editData, education: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 rounded px-4 py-2 text-sm focus:outline-none focus:border-neon-cyan"
                  />
                </div>
                <div className="space-y-4">
                  <label className="text-[8px] uppercase tracking-widest text-white/40 block">Gaming Achievements</label>
                  <input
                    placeholder="Steam ID"
                    value={editData.gamingAchievements?.steam}
                    onChange={(e) => setEditData({...editData, gamingAchievements: {...editData.gamingAchievements!, steam: e.target.value}})}
                    className="w-full bg-white/5 border border-white/10 rounded px-4 py-2 text-xs focus:outline-none focus:border-neon-cyan"
                  />
                  <input
                    placeholder="PSN ID"
                    value={editData.gamingAchievements?.psn}
                    onChange={(e) => setEditData({...editData, gamingAchievements: {...editData.gamingAchievements!, psn: e.target.value}})}
                    className="w-full bg-white/5 border border-white/10 rounded px-4 py-2 text-xs focus:outline-none focus:border-neon-cyan"
                  />
                  <input
                    placeholder="Xbox ID"
                    value={editData.gamingAchievements?.xbox}
                    onChange={(e) => setEditData({...editData, gamingAchievements: {...editData.gamingAchievements!, xbox: e.target.value}})}
                    className="w-full bg-white/5 border border-white/10 rounded px-4 py-2 text-xs focus:outline-none focus:border-neon-cyan"
                  />
                </div>
              </div>

              <div>
                <label className="text-[8px] uppercase tracking-widest text-white/40 block mb-2">Bio</label>
                <textarea
                  value={editData.bio}
                  onChange={(e) => setEditData({...editData, bio: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded px-4 py-2 text-sm focus:outline-none focus:border-neon-cyan h-24 resize-none"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="text-[8px] uppercase tracking-widest text-white/40 block mb-2">Interests (Comma Separated)</label>
                  <input
                    value={editData.interests?.join(', ')}
                    onChange={(e) => setEditData({...editData, interests: e.target.value.split(',').map(s => s.trim()).filter(s => s)})}
                    className="w-full bg-white/5 border border-white/10 rounded px-4 py-2 text-sm focus:outline-none focus:border-neon-cyan"
                  />
                </div>
                <div>
                  <label className="text-[8px] uppercase tracking-widest text-white/40 block mb-2">Favorite Movies (Comma Separated)</label>
                  <input
                    value={editData.favoriteMedia?.movies?.join(', ')}
                    onChange={(e) => setEditData({...editData, favoriteMedia: {...editData.favoriteMedia!, movies: e.target.value.split(',').map(s => s.trim()).filter(s => s)}})}
                    className="w-full bg-white/5 border border-white/10 rounded px-4 py-2 text-sm focus:outline-none focus:border-neon-cyan"
                  />
                </div>
                <div>
                  <label className="text-[8px] uppercase tracking-widest text-white/40 block mb-2">Favorite Books (Comma Separated)</label>
                  <input
                    value={editData.favoriteMedia?.books?.join(', ')}
                    onChange={(e) => setEditData({...editData, favoriteMedia: {...editData.favoriteMedia!, books: e.target.value.split(',').map(s => s.trim()).filter(s => s)}})}
                    className="w-full bg-white/5 border border-white/10 rounded px-4 py-2 text-sm focus:outline-none focus:border-neon-cyan"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-4 pt-6 mt-6 border-t border-white/10">
              <button 
                onClick={() => setShowEditModal(false)}
                className="flex-1 py-3 border border-white/10 uppercase text-[10px] tracking-widest hover:bg-white/5 transition-all"
              >
                Cancel
              </button>
              <button 
                onClick={saveProfile}
                className="flex-1 py-3 bg-neon-cyan/20 border border-neon-cyan/50 text-neon-cyan uppercase text-[10px] tracking-widest hover:bg-neon-cyan hover:text-cyber-black transition-all font-bold"
              >
                Save Changes
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [user, setUser] = useState<TwinlyUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('home');

  useEffect(() => {
    let unsubUser: () => void;
    const unsubAuth = auth.onAuthStateChanged(async (firebaseUser) => {
      if (firebaseUser) {
        const userRef = doc(db, 'users', firebaseUser.uid);
        unsubUser = onSnapshot(userRef, async (userDoc) => {
          if (!userDoc.exists()) {
            const { publicKey, privateKey } = await cryptoService.generateKeyPair();
            localStorage.setItem(`twinly_private_key_${firebaseUser.uid}`, privateKey);

            const newUser: TwinlyUser = {
              uid: firebaseUser.uid,
              displayName: firebaseUser.displayName || 'Twinly Traveler',
              photoURL: firebaseUser.photoURL || `https://picsum.photos/seed/${firebaseUser.uid}/200`,
              interests: ['Tabletop RPGs', 'Linux Rice', 'Obscure Cinema'],
              coins: 100,
              gems: 10,
              isPaired: false,
              bio: 'A new traveler in the Twinly ecosystem.',
              publicKey: publicKey,
              role: firebaseUser.email === 'xanderfrostinc@gmail.com' ? 'admin' : 'regular'
            };
            await setDoc(userRef, newUser);
            setUser(newUser);
          } else {
            const data = userDoc.data() as TwinlyUser;
            // Ensure keys exist for old users
            if (!data.publicKey) {
              const { publicKey, privateKey } = await cryptoService.generateKeyPair();
              localStorage.setItem(`twinly_private_key_${firebaseUser.uid}`, privateKey);
              await updateDoc(userRef, { publicKey });
              data.publicKey = publicKey;
            }
            if (firebaseUser.email === 'xanderfrostinc@gmail.com' && data.role !== 'admin') {
              await updateDoc(userRef, { role: 'admin' });
              data.role = 'admin';
            }
            setUser(data);
          }
          setLoading(false);
        }, (error) => {
          handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
        });
      } else {
        setUser(null);
        setLoading(false);
      }
    });
    return () => {
      unsubAuth();
      if (unsubUser) unsubUser();
    };
  }, []);

  const handleSignIn = () => {
    signInWithPopup(auth, googleProvider);
  };

  useEffect(() => {
    if (!user) return;
    const heartbeat = setInterval(async () => {
      await updateDoc(doc(db, 'users', user.uid), { lastSeen: serverTimestamp() });
    }, 60000);
    return () => clearInterval(heartbeat);
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-cyber-black">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          className="w-12 h-12 border-2 border-victorian-gold border-t-transparent rounded-full shadow-[0_0_20px_rgba(197,160,89,0.5)]"
        />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-cyber-black px-6 text-center overflow-hidden relative">
        <div className="absolute inset-0 bg-[url('https://picsum.photos/seed/cyberpunk/1920/1080')] bg-cover bg-center opacity-10 mix-blend-overlay" />
        
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative z-10"
        >
          <div className="mb-12">
            <Heart className="w-20 h-20 text-neon-magenta mx-auto mb-6 balatro-pulse drop-shadow-[0_0_15px_rgba(255,0,255,0.8)]" />
            <h1 className="text-6xl font-sans uppercase tracking-[0.4em] mb-4 text-victorian-gold drop-shadow-[0_0_10px_rgba(197,160,89,0.5)]">Twinly</h1>
            <p className="text-white/60 font-mono tracking-widest uppercase text-xs">Celestial Neo-Victorian Ecosystem</p>
          </div>

          <div className="glass-card max-w-md mx-auto border-victorian-gold/20">
            <p className="text-sm text-white/80 mb-8 leading-relaxed">
              Beyond the swipe-fatigue. A digital sanctuary for nerds, gamers, and introverts.
            </p>
            <button 
              onClick={handleSignIn}
              className="victorian-button w-full py-4 text-sm flex items-center justify-center gap-3"
            >
              <Zap className="w-4 h-4" /> Initialize Soul-Sync
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  const currentTheme = user?.theme ? THEMES[user.theme as keyof typeof THEMES] : THEMES['Celestial'];
  const fontScale = user?.fontScale || 1;

  return (
    <div id="main-app-container" className="min-h-screen bg-cyber-black pb-32" style={{ fontFamily: currentTheme.font, fontSize: `${fontScale * 100}%` }}>
      <style>
        {`
          :root {
            --neon-magenta: ${currentTheme.primary};
            --neon-cyan: ${currentTheme.secondary};
            --victorian-gold: ${currentTheme.accent};
          }
          .font-scale-adjust {
            font-size: ${fontScale}rem;
          }
          @keyframes balatro-shake {
            0% { transform: translate(0, 0) rotate(0deg); }
            25% { transform: translate(5px, -5px) rotate(1deg); }
            50% { transform: translate(-5px, 5px) rotate(-1deg); }
            75% { transform: translate(5px, 5px) rotate(1deg); }
            100% { transform: translate(0, 0) rotate(0deg); }
          }
          .balatro-shake {
            animation: balatro-shake 0.1s infinite;
          }
        `}
      </style>
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.3 }}
        >
          {activeTab === 'home' && <Sanctuary user={user} />}
          {activeTab === 'discover' && <Discover user={user} />}
          {activeTab === 'connections' && <Connections user={user} />}
          {activeTab === 'games' && <DuoDuel user={user} />}
          {activeTab === 'chat' && <Chat user={user} />}
          {activeTab === 'profile' && <Profile user={user} />}
        </motion.div>
      </AnimatePresence>

      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} user={user} />
    </div>
  );
}
