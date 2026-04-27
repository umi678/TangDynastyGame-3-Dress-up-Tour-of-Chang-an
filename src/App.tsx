/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronRight, ChevronLeft, Info, Download, Share2, Play, RefreshCw, X, CheckCircle2, History } from 'lucide-react';
import { CLOTHING_DATA, NPC_DATA, ClothingItem, NPC } from './constants';

// --- Components ---

/**
 * Layered Character Component
 */
const CharacterLayer: React.FC<{
  selectedItems: Record<string, string>;
  activeCat?: string;
  className?: string;
  isMini?: boolean;
}> = ({ selectedItems, activeCat, className, isMini }) => {
  // Ordered by layer depth. We swap so 'inner' is generally on top of 'hair' 
  // because the user's hair images appear to be opaque portraits.
  const categories: ClothingItem['category'][] = ['hair', 'inner'];
  
  return (
    <div className={`relative ${className} flex items-center justify-center overflow-hidden`}>
      {categories.map((cat) => {
        const itemId = selectedItems[cat];
        const item = CLOTHING_DATA.find((i) => i.id === itemId);
        if (!item) return null;
        
        // If this is the active category being selected, show it on very top
        const zIndex = cat === activeCat ? 10 : categories.indexOf(cat);
        
        return (
          <img
            key={cat}
            src={item.image}
            alt={item.name}
            className="absolute inset-0 w-full h-full object-contain"
            style={{ zIndex }}
            onError={(e) => {
              // Fallback for missing images during dev - show path for debugging
              (e.target as HTMLImageElement).src = `https://placehold.co/400x800/e5e7eb/6b7280?text=${encodeURIComponent(item.image.split('/').pop() || item.name)}`;
            }}
          />
        );
      })}
    </div>
  );
};

export default function App() {
  const [scene, setScene] = useState<'start' | 'dressup' | 'world' | 'poster'>('start');
  const [selectedItems, setSelectedItems] = useState<Record<string, string>>({
    inner: 'inner-white',
    hair: 'hair-1',
  });
  const [lastInfo, setLastInfo] = useState<string>('欢迎品鉴大唐华服之美。');
  const [activeCat, setActiveCat] = useState<string>('hair');
  
  // Game state
  const [worldPos, setWorldPos] = useState(0); // 0 to 100
  const [completedNPCs, setCompletedNPCs] = useState<string[]>([]);
  const [activeDialogue, setActiveDialogue] = useState<NPC | null>(null);
  const [dialogueResult, setDialogueResult] = useState<{ isCorrect: boolean; text: string } | null>(null);
  const [direction, setDirection] = useState<'left' | 'right'>('right');
  const [isWalking, setIsWalking] = useState(false);
  const [progressStage, setProgressStage] = useState(0); // 0: base, 1: palace-lady, 2: flower-girl, 3: scholar
  const walkTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const pressedKeysRef = useRef<Set<string>>(new Set());

  // Character Image Mapping
  const getCharacterImage = () => {
    if (progressStage === 1) return "/仕女行走图2.png";
    if (progressStage === 2) return "/仕女行走图3.png";
    if (progressStage === 3) return "/仕女行走图4.png";
    return "/仕女行走图.png";
  };

  // Walking logic
  useEffect(() => {
    if (scene !== 'world') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (activeDialogue) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        pressedKeysRef.current.add(e.key);
        setIsWalking(true);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        pressedKeysRef.current.delete(e.key);
        if (pressedKeysRef.current.size === 0) {
          setIsWalking(false);
        }
      }
    };

    const moveInterval = setInterval(() => {
      if (activeDialogue) {
        setIsWalking(false);
        return;
      }
      if (pressedKeysRef.current.has('ArrowLeft')) {
        setWorldPos(prev => Math.max(0, prev - 1.5));
        setDirection('left');
      }
      if (pressedKeysRef.current.has('ArrowRight')) {
        setWorldPos(prev => Math.min(100, prev + 1.5));
        setDirection('right');
      }
    }, 30);

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      clearInterval(moveInterval);
      pressedKeysRef.current.clear(); // Clear on unmount/re-init
    };
  }, [scene, activeDialogue]);

  // Trigger Dialogue
  useEffect(() => {
    if (scene !== 'world' || activeDialogue) return;
    
    NPC_DATA.forEach((npc, idx) => {
      if (completedNPCs.includes(npc.id)) return;
      
      // Calculate worldPos where NPC aligns with screen center (50vw)
      // npcLeftPercent: 20, 40, 60, 80 % of 400vw
      const npcLeftPercent = (idx + 1) * 20;
      const npcPosInVW = (npcLeftPercent / 100) * 400; // 80, 160, 240, 320 vw
      
      // npcPosInVW - worldPos * 3 == 50
      const npcTriggerPos = (npcPosInVW - 50) / 3;
      
      if (Math.abs(worldPos - npcTriggerPos) < 3) {
        setActiveDialogue(npc);
      }
    });
  }, [worldPos, scene, activeDialogue, completedNPCs]);

  const handleDressUpSelect = (item: ClothingItem) => {
    setSelectedItems(prev => ({ ...prev, [item.category]: item.id }));
    setLastInfo(item.info);
  };

  const handleAnswer = (index: number) => {
    if (!activeDialogue) return;
    const isCorrect = index === activeDialogue.correctAnswer;
    setDialogueResult({
      isCorrect,
      text: isCorrect ? `答对了！获得奖励：${activeDialogue.unlockedItem}` : activeDialogue.explanation
    });
    
    if (isCorrect) {
      setCompletedNPCs(prev => [...prev, activeDialogue.id]);
      // Update progression Stage
      if (activeDialogue.id === 'npc-1') setProgressStage(1);
      if (activeDialogue.id === 'npc-2') setProgressStage(2);
      if (activeDialogue.id === 'npc-3') setProgressStage(3);
      if (activeDialogue.id === 'npc-4') setProgressStage(3); // Keep at 3 or add 4 if image exists
    }
  };

  // --- Scene Components ---

  const StartScreen = () => (
    <div className="flex flex-col items-center justify-center h-screen bg-[#F5F2ED] px-6 text-center">
      <div className="absolute top-0 w-full h-16 bg-[#BC3C29] border-b-4 border-[#D9A05B] flex items-center px-8 shadow-md">
        <div className="w-10 h-10 rounded-full bg-[#D9A05B] border-2 border-white flex items-center justify-center text-[#3A1E1A] font-bold">唐</div>
      </div>

      <motion.h1 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-7xl font-bold text-[#BC3C29] mb-4 tracking-[0.2em] font-serif leading-tight drop-shadow-sm"
      >
        大唐仕女游长安
      </motion.h1>
      <motion.p 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="text-[#3A1E1A] text-2xl mb-16 italic font-serif opacity-80"
      >
        - Chang'an Adventure -
      </motion.p>
      
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setScene('dressup')}
        className="bg-[#D9A05B] text-[#3A1E1A] px-16 py-6 rounded-sm text-2xl font-bold shadow-[4px_4px_0px_#3A1E1A] border-2 border-[#3A1E1A] flex items-center gap-4 hover:brightness-110 transition-all"
      >
        开启盛唐旅程 <Play size={28} fill="currentColor" />
      </motion.button>

      <div className="absolute bottom-12 text-[#BC3C29] text-sm tracking-widest font-bold opacity-40">
        云想衣裳花想容 · 春风拂槛露华浓
      </div>
    </div>
  );

  const DressUpScreen = () => {
    const cats = [
      { id: 'hair', name: '发饰' },
      { id: 'inner', name: '襦裙' },
    ];

    const currentSelectedItem = CLOTHING_DATA.find(i => i.id === selectedItems[activeCat]);

    return (
      <div className="flex flex-col md:flex-row h-screen bg-[#F5F2ED]">
        {/* Header (Desktop) */}
        <header className="absolute top-0 w-full h-16 bg-[#BC3C29] border-b-4 border-[#D9A05B] flex items-center justify-between px-8 shadow-md z-50">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-[#D9A05B] border-2 border-white flex items-center justify-center text-[#3A1E1A] font-bold">唐</div>
            <h1 className="text-2xl text-white font-bold tracking-widest">大唐仕女游长安 <span className="text-sm font-normal opacity-80 italic">- dressing room -</span></h1>
          </div>
          <div className="flex gap-4">
             <button onClick={() => setScene('world')} className="px-6 py-1 bg-[#D9A05B] text-[#3A1E1A] rounded border-2 border-[#3A1E1A] hover:brightness-110 transition-all font-bold shadow-[2px_2px_0px_#3A1E1A]">行走长安</button>
          </div>
        </header>

        {/* Left Side: Items Selection */}
        <aside className="w-full md:w-[320px] bg-[#EDE4D5] border-r-2 border-[#D9A05B] flex flex-col pt-16 z-10">
          <div className="p-4 border-b border-[#D9A05B] bg-[#D9A05B]/10 flex items-center gap-2">
            <span className="w-2 h-2 bg-[#BC3C29] rotate-45"></span>
            <h2 className="text-[#3A1E1A] font-bold">霓裳羽衣 · 换装</h2>
          </div>
          
          {/* Categories Tab */}
          <div className="flex border-b border-[#D9A05B] bg-[#E5D9C4]">
            {cats.map(cat => (
              <button
                key={cat.id}
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  setActiveCat(cat.id);
                }}
                className={`flex-1 py-3 text-xs font-bold transition-all ${
                  activeCat === cat.id ? 'bg-[#D9A05B] text-white' : 'text-[#3A1E1A] hover:bg-[#D9A05B]/20'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Items Grid */}
          <div className="flex-1 p-4 grid grid-cols-2 gap-3 overflow-y-auto content-start">
            {CLOTHING_DATA.filter(i => i.category === activeCat).map(item => {
              const isSelected = selectedItems[activeCat] === item.id;
              return (
                <div
                  key={item.id}
                  onClick={() => handleDressUpSelect(item)}
                  className={`aspect-[3/4] bg-white border-2 rounded p-2 flex flex-col items-center cursor-pointer shadow-sm relative transition-all ${
                    isSelected 
                    ? 'border-[#BC3C29] ring-2 ring-[#BC3C29]' 
                    : 'border-[#D9A05B]/50 hover:border-[#BC3C29]'
                  }`}
                >
                  <div className="w-full flex-1 bg-[#F9F6F1] flex items-center justify-center p-2 pointer-events-none">
                    <img src={item.image} alt={item.name} className="max-h-full object-contain" 
                      onError={(e) => (e.target as HTMLImageElement).src = `https://placehold.co/100x150/F9F6F1/BC3C29?text=${item.name}`}
                    />
                  </div>
                  <p className="text-[10px] mt-2 font-bold text-[#3A1E1A] truncate w-full text-center">{item.name}</p>
                  {isSelected && (
                    <div className="absolute top-1 right-1 bg-[#BC3C29] text-white text-[8px] px-1 font-bold z-10">已穿戴</div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="p-4 bg-[#3A1E1A] text-[#F5F2ED] text-xs h-24 overflow-y-auto">
            <p className="italic font-serif leading-relaxed opacity-90">
              「{currentSelectedItem?.name || '华服'}」：{lastInfo}
            </p>
          </div>
        </aside>

        {/* Center: Character Stage */}
        <div className="flex-1 relative bg-gradient-to-b from-[#F9F6F1] to-[#E5D9C4] flex items-center justify-center pt-16">
          <div className="relative w-full max-w-sm aspect-[1/2] rounded-t-full bg-[#D9A05B]/10 border-x-4 border-[#D9A05B]/20 flex items-center justify-center">
             {/* Character */}
             <div className="relative w-[300px] h-[600px] mt-20">
                <CharacterLayer 
                  selectedItems={selectedItems} 
                  activeCat={activeCat}
                  className="w-full h-full drop-shadow-[0_20px_50px_rgba(58,30,26,0.3)]" 
                />
                <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 w-48 h-8 bg-black/10 blur-xl rounded-[100%]"></div>
             </div>
          </div>

          {/* Floating UI */}
          <div className="absolute right-8 top-24 flex flex-col gap-4">
             <div onClick={() => setScene('start')} className="w-12 h-12 bg-white/90 border-2 border-[#D9A05B] rounded-full flex items-center justify-center cursor-pointer shadow-lg hover:scale-105 transition-transform group">
                <RefreshCw size={18} className="text-[#BC3C29] group-hover:rotate-180 transition-transform duration-500" />
             </div>
          </div>
        </div>
      </div>
    );
  };


  const WorldScreen = () => (
    <div 
      className="h-screen relative overflow-hidden bg-[#F5F2ED] flex flex-col focus:outline-none" 
      tabIndex={0}
    >
      {/* Top Header Overlay */}
      <header className="absolute top-0 w-full h-16 bg-[#BC3C29] border-b-4 border-[#D9A05B] flex items-center justify-between px-8 shadow-md z-30">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-full bg-[#D9A05B] border-2 border-white flex items-center justify-center text-[#3A1E1A] font-bold">唐</div>
          <h1 className="text-xl text-white font-bold tracking-widest">长安游记 <span className="text-xs font-normal opacity-70">- Exploring -</span></h1>
        </div>
        <div className="flex items-center gap-6">
          <div className="flex flex-col items-end">
            <span className="text-[10px] text-white uppercase tracking-tighter opacity-70">Cultural Points</span>
            <span className="text-xl text-[#FFD700] font-mono leading-none">{completedNPCs.length * 400}</span>
          </div>
          <button onClick={() => setScene('dressup')} className="px-4 py-1 bg-[#D9A05B] text-[#3A1E1A] rounded border border-[#3A1E1A] hover:brightness-110 transition-all font-bold">易服</button>
        </div>
      </header>

      {/* World Content */}
      <div className="flex-1 relative overflow-hidden bg-gradient-to-b from-[#F5F2ED] to-[#E5D9C4]">
        {/* Scrollable Background */}
        <div 
          className="absolute top-0 h-full flex transition-transform duration-75 ease-linear"
          style={{ transform: `translateX(-${worldPos * 3}vw)`, width: '400vw' }}
        >
          <img 
            src="/长安横版背景长图.png" 
            alt="长安西市" 
            className="h-full w-full object-cover opacity-60 mix-blend-multiply"
            onError={(e) => (e.target as HTMLImageElement).src = "https://placehold.co/4000x1080/E5D9C4/3A1E1A?text=长安西市长图背景"}
          />
          
          {/* NPCs */}
          {NPC_DATA.map((npc, idx) => (
            <div 
              key={npc.id}
              className="absolute bottom-12 flex flex-col items-center"
              style={{ left: `${(idx + 1) * 20}%` }}
            >
              <div className="mb-4 px-2 py-0.5 bg-white rounded border border-[#3A1E1A] text-[10px] font-bold shadow-sm whitespace-nowrap">
                {npc.role} · {npc.name}
              </div>
              <img 
                src={npc.image} 
                alt={npc.name} 
                className="h-[420px] object-contain filter drop-shadow-[0_10px_20px_rgba(0,0,0,0.3)]"
                onError={(e) => (e.target as HTMLImageElement).src = `https://placehold.co/200x400/D9A05B/3A1E1A?text=${npc.name}`}
              />
            </div>
          ))}
        </div>

        {/* Player Character */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <motion.div 
            animate={{ 
              scaleX: direction === 'right' ? 1 : -1,
              y: isWalking ? [0, -15, 0] : 0,
              rotate: isWalking ? [0, 2, -2, 0] : 0
            }}
            transition={{
              y: {
                repeat: isWalking ? Infinity : 0,
                duration: 0.4,
                ease: "easeInOut"
              },
              rotate: {
                repeat: isWalking ? Infinity : 0,
                duration: 0.4,
                ease: "easeInOut"
              },
              scaleX: { duration: 0.3 }
            }}
            className="h-[450px] aspect-[1/2] mt-24 relative"
          >
            <img 
              src={getCharacterImage()} 
              alt="Character" 
              className="w-full h-full object-contain drop-shadow-2xl"
              onError={(e) => (e.target as HTMLImageElement).src = "https://placehold.co/400x800/e5e7eb/6b7280?text=仕女"}
            />
          </motion.div>
        </div>

        {/* Dialogue Box */}
        <AnimatePresence>
          {activeDialogue && (
            <motion.div 
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 50 }}
              className="absolute bottom-32 left-1/2 -translate-x-1/2 w-[80%] max-w-2xl bg-white/95 border-4 border-[#D9A05B] p-6 flex gap-6 items-start shadow-2xl z-40"
            >
              <div className="w-20 h-20 bg-[#BC3C29] flex-shrink-0 border-2 border-[#3A1E1A] overflow-hidden">
                <img src={activeDialogue.image} className="w-full h-full object-cover" 
                  onError={(e) => (e.target as HTMLImageElement).src = `https://placehold.co/80x80/BC3C29/F5F2ED?text=${activeDialogue.name[0]}`}
                />
              </div>
              <div className="flex-1">
                <h4 className="text-[#BC3C29] font-bold mb-1">{activeDialogue.name}：</h4>
                {!dialogueResult ? (
                  <>
                    <p className="text-sm text-[#3A1E1A] font-bold leading-relaxed mb-4">“{activeDialogue.dialogue}”</p>
                    <p className="text-xs text-[#BC3C29] mb-3 border-l-2 border-[#BC3C29] pl-2">{activeDialogue.question}</p>
                    <div className="grid grid-cols-2 gap-3">
                      {activeDialogue.options.map((opt, i) => (
                        <button 
                          key={i} 
                          onClick={() => handleAnswer(i)}
                          className="px-4 py-2 bg-[#F5F2ED] border border-[#D9A05B] text-[11px] font-bold hover:bg-[#BC3C29] hover:text-white transition-colors"
                        >
                          {String.fromCharCode(65 + i)}. {opt}
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="space-y-4">
                    <p className={`text-lg font-bold ${dialogueResult.isCorrect ? 'text-green-700' : 'text-red-700'}`}>
                      {dialogueResult.isCorrect ? '正解！' : '未必如此...'}
                    </p>
                    <p className="text-sm text-[#3A1E1A] italic">{dialogueResult.text}</p>
                    <button 
                      onClick={() => { setActiveDialogue(null); setDialogueResult(null); }}
                      className="px-6 py-2 bg-[#BC3C29] text-white text-xs font-bold shadow-[2px_2px_0px_#3A1E1A]"
                    >
                      继续前行
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Ground Controls Layer */}
      <div className="h-28 bg-[#E5D9C4] border-t-4 border-[#3A1E1A] flex items-center justify-between px-12 z-20">
        <div className="flex gap-4">
          <button 
            onMouseDown={() => {
              pressedKeysRef.current.add('ArrowLeft');
              setIsWalking(true);
              setDirection('left');
            }}
            onMouseUp={() => {
              pressedKeysRef.current.delete('ArrowLeft');
              if (pressedKeysRef.current.size === 0) setIsWalking(false);
            }}
            onMouseLeave={() => {
              pressedKeysRef.current.delete('ArrowLeft');
              if (pressedKeysRef.current.size === 0) setIsWalking(false);
            }}
            onTouchStart={(e) => {
              e.preventDefault();
              pressedKeysRef.current.add('ArrowLeft');
              setIsWalking(true);
              setDirection('left');
            }}
            onTouchEnd={(e) => {
              e.preventDefault();
              pressedKeysRef.current.delete('ArrowLeft');
              if (pressedKeysRef.current.size === 0) setIsWalking(false);
            }}
            className="w-14 h-14 rounded-full bg-[#3A1E1A] border-2 border-[#D9A05B] flex items-center justify-center text-white text-3xl hover:brightness-125 transition-all shadow-md active:scale-95 touch-none select-none"
          >
            ◀
          </button>
          <button 
            onMouseDown={() => {
              pressedKeysRef.current.add('ArrowRight');
              setIsWalking(true);
              setDirection('right');
            }}
            onMouseUp={() => {
              pressedKeysRef.current.delete('ArrowRight');
              if (pressedKeysRef.current.size === 0) setIsWalking(false);
            }}
            onMouseLeave={() => {
              pressedKeysRef.current.delete('ArrowRight');
              if (pressedKeysRef.current.size === 0) setIsWalking(false);
            }}
            onTouchStart={(e) => {
              e.preventDefault();
              pressedKeysRef.current.add('ArrowRight');
              setIsWalking(true);
              setDirection('right');
            }}
            onTouchEnd={(e) => {
              e.preventDefault();
              pressedKeysRef.current.delete('ArrowRight');
              if (pressedKeysRef.current.size === 0) setIsWalking(false);
            }}
            className="w-14 h-14 rounded-full bg-[#3A1E1A] border-2 border-[#D9A05B] flex items-center justify-center text-white text-3xl hover:brightness-125 transition-all shadow-md active:scale-95 touch-none select-none"
          >
            ▶
          </button>
        </div>
        <div className="text-center group cursor-default">
          <p className="text-[10px] text-[#3A1E1A] font-bold uppercase tracking-[0.2em] opacity-60 mb-1">Current Location</p>
          <h3 className="text-2xl font-bold text-[#3A1E1A] font-serif">西市 · 熙攘繁华</h3>
        </div>
        <div className="flex gap-4 items-center">
          <div className="text-right">
             <p className="text-[10px] text-[#BC3C29] font-bold">游历进度</p>
             <p className="text-xs text-[#3A1E1A]">{completedNPCs.length} / 4</p>
          </div>
          {completedNPCs.length >= 3 && (
            <button 
              onClick={() => setScene('poster')}
              className="px-6 py-3 bg-[#BC3C29] text-white font-bold rounded-sm shadow-[4px_4px_0px_#3A1E1A] border-2 border-[#3A1E1A] animate-pulse"
            >
              生成海报
            </button>
          )}
        </div>
      </div>
    </div>
  );

  const PosterScreen = () => {
    const posterRef = useRef<HTMLDivElement>(null);

    return (
      <div className="min-h-screen bg-[#EDE4D5] flex flex-col items-center p-6 sm:p-12 overflow-y-auto pt-24 pb-24">
        <div 
          ref={posterRef}
          className="w-full max-w-lg aspect-[3/4] bg-[#F5F2ED] shadow-2xl relative p-12 border-4 border-[#D9A05B] flex flex-col items-center justify-center"
        >
          {/* Scroll Border Removed */}

          <div className="flex-1 w-full relative mb-6 mt-4 px-4 flex flex-col">
            {/* Background Pattern */}
            <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#D9A05B 1px, transparent 0)', backgroundSize: '15px 15px' }}></div>
            
            <div className="flex-1 relative mb-6">
              <div className="w-full h-full border-2 border-[#3A1E1A] p-1 bg-white flex items-center justify-center">
                <img 
                  src="/海报图.png"
                  alt="Final Poster"
                  className="max-w-full max-h-full object-contain"
                  onError={(e) => (e.target as HTMLImageElement).src = "https://placehold.co/600x600/F5F2ED/3A1E1A?text=长安海报"}
                />
              </div>
              <div className="absolute top-0 right-0 bg-[#BC3C29] text-white p-2 [writing-mode:vertical-rl] tracking-widest font-serif text-sm border-b-4 border-l-4 border-[#D9A05B]">
                 大唐盛世 · 华裾留影
              </div>
            </div>

            <div className="border-t-2 border-[#3A1E1A] pt-4 flex justify-between items-end">
              <div className="space-y-1">
                <h4 className="font-serif text-xl text-[#3A1E1A] font-bold tracking-widest">制作专属于你的仕女图</h4>
                <p className="text-[10px] text-[#3A1E1A] max-w-[140px] opacity-80 leading-relaxed italic">此去长安西多雅士，览尽万国风情。霓裳羽衣，不负春光。</p>
                <p className="text-[10px] text-[#BC3C29] font-bold mt-2">{new Date().toLocaleDateString('zh-CN')} · 长安</p>
              </div>
              <div className="flex flex-col items-center">
                 <div className="w-20 h-20 border-2 border-[#D9A05B] bg-white flex items-center justify-center overflow-hidden">
                    <img 
                      src="/印章素材.jpg" 
                      alt="Stamp" 
                      className="w-full h-full object-cover"
                      onError={(e) => (e.target as HTMLImageElement).src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="%23BC3C29"/><text x="50%" y="50%" fill="white" font-size="20" text-anchor="middle" dominant-baseline="middle">旅印</text></svg>'}
                    />
                 </div>
                 <span className="text-[8px] mt-1 uppercase text-[#3A1E1A] font-bold tracking-tighter">Verified Lady</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 flex gap-4 w-full max-w-sm">
          <button className="flex-1 bg-[#BC3C29] text-white py-4 rounded-sm flex items-center justify-center gap-2 font-bold shadow-[4px_4px_0px_#3A1E1A] border-2 border-[#3A1E1A]">
             <Download size={20} /> 保存相册
          </button>
          <button className="flex-1 bg-white border-2 border-[#3A1E1A] text-[#3A1E1A] py-4 rounded-sm flex items-center justify-center gap-2 font-bold shadow-[4px_4px_0px_#D9A05B]">
            <Share2 size={20} /> 一键分享
          </button>
        </div>

        <button 
          onClick={() => { setScene('world'); setCompletedNPCs([]); }}
          className="mt-8 text-[#BC3C29] font-bold flex items-center gap-2 border-b-2 border-[#BC3C29] pb-1 hover:opacity-80 transition-opacity"
        >
          <RefreshCw size={16} /> 重新开启游历
        </button>
      </div>
    );
  };

  return (
    <div className="font-serif text-[#3A1E1A] rice-paper min-h-screen">
      {/* Frame Border - Global Design Element */}
      <div className="fixed inset-0 border-8 border-[#3A1E1A] pointer-events-none z-[100] hidden sm:block"></div>
      
      <AnimatePresence mode="wait">
        {scene === 'start' && <StartScreen key="start" />}
        {scene === 'dressup' && <DressUpScreen key="dressup" />}
        {scene === 'world' && <WorldScreen key="world" />}
        {scene === 'poster' && <PosterScreen key="poster" />}
      </AnimatePresence>
    </div>
  );
}
