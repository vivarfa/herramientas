import React from 'react';
import {
  FileSpreadsheet,
  Percent,
  SearchCheck,
  FileCheck2,
  ArrowLeftRight,
  Wallet,
  CalendarClock,
  ShieldAlert,
  Clock,
  AreaChart,
  Briefcase,
  Landmark,
  Gift,
  Plane,
  Calculator,
  BookCopy,
  SpellCheck,
  Ruler,
  Link as LinkIcon,
  TrendingUp,
  DollarSign,
  type LucideIcon,
} from 'lucide-react';
import type { ToolIconName } from '@/lib/catalogo';

const ICON_MAP: Record<ToolIconName, LucideIcon> = {
  FileSpreadsheet,
  Percent,
  SearchCheck,
  FileCheck2,
  ArrowLeftRight,
  Wallet,
  CalendarClock,
  ShieldAlert,
  Clock,
  AreaChart,
  Briefcase,
  Landmark,
  Gift,
  Plane,
  Calculator,
  BookCopy,
  SpellCheck,
  Ruler,
  Link: LinkIcon,
  TrendingUp,
  DollarSign,
};

export function ToolIcon({ name, className = 'h-4 w-4' }: { name: ToolIconName; className?: string }) {
  const Icon = ICON_MAP[name] ?? Calculator;
  return <Icon className={className} aria-hidden={true} />;
}
