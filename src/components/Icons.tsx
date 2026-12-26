import {
  Wifi, Waves, ChefHat, Wind, Tv, ShieldCheck, Car, Sparkles, Shirt, Dumbbell,
  Headphones, Shield, Sofa, CalendarDays, MapPin, Laptop, Sun, Coffee, BedDouble,
  Bath, KeyRound, Star, type LucideIcon,
} from 'lucide-react'

const MAP: Record<string, LucideIcon> = {
  wifi: Wifi, pool: Waves, waves: Waves, kitchen: ChefHat, 'chef-hat': ChefHat,
  air_conditioning: Wind, wind: Wind, smart_tv: Tv, tv: Tv, security: ShieldCheck,
  'shield-check': ShieldCheck, parking: Car, car: Car, housekeeping: Sparkles,
  sparkles: Sparkles, laundry: Shirt, shirt: Shirt, gym: Dumbbell, dumbbell: Dumbbell,
  headphones: Headphones, shield: Shield, sofa: Sofa, calendar: CalendarDays,
  'calendar-days': CalendarDays, 'map-pin': MapPin, workspace: Laptop, balcony: Sun,
  coffee: Coffee, bed: BedDouble, bath: Bath, key: KeyRound, star: Star,
}

export function Icon({ name, className = 'h-5 w-5' }: { name: string; className?: string }) {
  const Cmp = MAP[name] || Sparkles
  return <Cmp className={className} strokeWidth={1.6} />
}

export function BrandMark({ className = 'h-10 w-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <rect x="1" y="1" width="46" height="46" rx="14" fill="#5C1F2E" />
      <rect x="1" y="1" width="46" height="46" rx="14" stroke="#C5A46D" strokeOpacity="0.55" strokeWidth="1.5" />
      <path d="M13 33V19.5L24 12L35 19.5V33" stroke="#E6D2A8" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 33V24.5H28V33" stroke="#E6D2A8" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M17 20H31" stroke="#C5A46D" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  )
}
