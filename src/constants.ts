/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ClothingItem {
  id: string;
  name: string;
  category: 'base' | 'inner' | 'outer' | 'shawl' | 'hair' | 'jewelry' | 'makeup';
  image: string;
  info: string;
}

export interface NPC {
  id: string;
  name: string;
  role: string;
  image: string;
  dialogue: string;
  question: string;
  options: string[];
  correctAnswer: number;
  unlockedItem:string;
  explanation: string;
}

export const CLOTHING_DATA: ClothingItem[] = [
  { id: 'inner-white', name: '素雅白裙', category: 'inner', image: '/白色襦裙.jpg', info: '洁白无瑕的襦裙，素雅而不失风韵。' },
  { id: 'inner-pink', name: '娇俏粉裙', category: 'inner', image: '/粉色襦裙.jpg', info: '粉黛如花，尽显盛唐少女的活泼。' },
  { id: 'inner-red', name: '正红大裙', category: 'inner', image: '/红色襦裙.jpg', info: '正红色彰显喜庆与尊贵，是盛大节日的首选。' },
  { id: 'hair-1', name: '云髻', category: 'hair', image: '/发型1.jpg', info: '如云般的发髻，是唐代仕女最经典的造型。' },
  { id: 'hair-2', name: '垂髻', category: 'hair', image: '/发型2.jpg', info: '垂于耳侧，娇羞可人。' },
  { id: 'hair-3', name: '高髻', category: 'hair', image: '/发型3.jpg', info: '高挺耸立，雍容华贵。' },
];

export const NPC_DATA: NPC[] = [
  {
    id: 'npc-1',
    name: '李宫人',
    role: '宫廷仕女',
    image: '/宫廷仕女 NPC.png',
    dialogue: '这位姊姊，可知这宫中流行的“斜红”妆容是何来历？',
    question: '“斜红”妆容的特点是在哪里画红色线条？',
    options: ['额头', '嘴角两侧', '眉尖', '眼角旁'],
    correctAnswer: 3,
    unlockedItem:'披帛',
    explanation: '斜红是唐代妆容的一种，通常在眼角旁画两条红色的月牙形线条。',
  },
  {
    id: 'npc-2',
    name: '娇娇',
    role: '长安花娘',
    image: '/长安花娘 NPC.png',
    dialogue: '小女子刚采来一篮牡丹，不知在这长安城中，牡丹有何称号？',
    question: '牡丹在唐代被称为？',
    options: ['百花之首', '国色天香', '富贵之花', '花中皇后'],
    correctAnswer: 1,
    unlockedItem:'花钿',
    explanation: '唐人极爱牡丹，称其为“国色天香”。',
  },
  {
    id: 'npc-3',
    name: '王生',
    role: '文人墨客',
    image: '/文人墨客 NPC.png',
    dialogue: '此情此景，若无诗句应衬，岂不可惜？',
    question: '“云想衣裳花想容”描述的是哪位著名女性？',
    options: ['上官婉儿', '杨玉环', '武则天', '西施'],
    correctAnswer: 1,
    unlockedItem:'扇子',
    explanation: '李白《清平调》中这一句正是形容杨贵妃的盛世美颜。',
  },
  {
    id: 'npc-4',
    name: '阿里',
    role: '西域胡商',
    image: '/西域胡商 NPC.png',
    dialogue: '我从极西之地带来了最轻薄的丝绸，你猜猜它的名字？',
    question: '那种“轻如蝉翼”的丝绸织物叫什么？',
    options: ['锦', '绣', '纱', '罗'],
    correctAnswer: 2,
    unlockedItem:'海报背景',
    explanation: '“纱”是唐代最轻薄的真丝织物，常用于制作大袖衫。',
  },
];
