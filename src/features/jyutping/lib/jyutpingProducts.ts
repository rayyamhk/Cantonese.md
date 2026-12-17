import type { ComponentType } from 'react';
import {
  IconKeyboard,
  IconLayoutGrid,
  IconStairs,
  IconTransform,
} from '@tabler/icons-react';
import { type Address, addresses } from '@/lib/addresses';

export type JyutpingProduct = {
  label: string;
  address: Address;
  /** One line for its tile on the home page. */
  description: string;
  icon: ComponentType<{ className?: string }>;
  /** Gives one puzzle a day, so its tile says 每日一題. */
  daily: boolean;
  /** Whether the home page has a tile for it. The header lists every product. */
  onHome: boolean;
  /** A large tile is two rows tall, from a medium screen up. */
  homeTile: 'large' | 'small';
};

// Every Jyutping product with a page, in the order the header and the home page
// list them. A new product adds itself here.
export const jyutpingProducts: JyutpingProduct[] = [
  {
    label: '粵拼Ladder',
    address: addresses.jyutpingLadder,
    description: '由一個字行到另一個字，每步只改一樣。',
    icon: IconStairs,
    daily: true,
    onHome: true,
    homeTile: 'large',
  },
  {
    label: '粵拼Jyutdle',
    address: addresses.jyutdle,
    description: '六次機會，估出今日嗰個字嘅粵拼。',
    icon: IconLayoutGrid,
    daily: true,
    onHome: true,
    homeTile: 'large',
  },
  {
    label: '粵拼練習',
    address: addresses.jyutpingPractice,
    description: '睇字打粵拼，每局十題。',
    icon: IconKeyboard,
    daily: false,
    onHome: true,
    homeTile: 'small',
  },
  {
    label: '粵拼轉換器',
    address: addresses.jyutpingConverter,
    description: '中文即刻變粵拼，一撳複製。',
    icon: IconTransform,
    daily: false,
    onHome: true,
    homeTile: 'small',
  },
];
