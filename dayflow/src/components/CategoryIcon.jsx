import { BookOpen, Briefcase, Code, Coffee, Dumbbell, GraduationCap, HeartPulse, Music, Palette, Plane, ShoppingCart, Sprout, Star, Target, User, Wallet } from 'lucide-react';

export const ICONS = { Briefcase, GraduationCap, Wallet, HeartPulse, Sprout, User, BookOpen, Dumbbell, Coffee, Music, ShoppingCart, Plane, Code, Star, Target, Palette };

/** Ikon kategori; bila nama ikon tidak dikenal, tampil titik berwarna. */
export default function CategoryIcon({ name, color = '#94a3b8', size = 14 }) {
  const Icon = ICONS[name];
  if (!Icon) return <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} aria-hidden />;
  return <Icon size={size} color={color} aria-hidden />;
}
