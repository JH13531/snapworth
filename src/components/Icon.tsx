import {
  Wallet, PiggyBank, TrendingUp, Gem, Building, Shield, HandCoins, CircleDot,
  CreditCard, House, Car, Landmark, Coins, Smartphone, ShoppingBag,
  type LucideIcon,
} from 'lucide-react'
import { isImageIcon } from '@/lib/icon-image'

export { isImageIcon }

const map: Record<string, LucideIcon> = {
  wallet: Wallet, 'piggy-bank': PiggyBank, 'trending-up': TrendingUp, gem: Gem,
  building: Building, shield: Shield, 'hand-coins': HandCoins, 'circle-dot': CircleDot,
  'credit-card': CreditCard, house: House, car: Car, landmark: Landmark, coins: Coins,
  smartphone: Smartphone, 'shopping-bag': ShoppingBag,
}

const EMOJI_RE = /^\p{Emoji_Presentation}|\p{Extended_Pictographic}/u

export function isEmoji(name: string): boolean {
  return EMOJI_RE.test(name.trim())
}

export function Icon({ name, size = 20, className }: { name: string; size?: number; className?: string }) {
  if (isImageIcon(name)) {
    const dim = Math.round(size * 1.4)
    return (
      <img
        src={name}
        alt=""
        className={className}
        style={{ width: dim, height: dim, objectFit: 'cover', borderRadius: '0.375rem' }}
      />
    )
  }
  if (isEmoji(name)) {
    return (
      <span
        className={className}
        style={{ fontSize: size * 0.85, lineHeight: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
      >
        {name}
      </span>
    )
  }
  const Cmp = map[name]
  if (Cmp) {
    return <Cmp size={size} className={className} />
  }
  const trimmed = name.trim()
  if (trimmed) {
    const chars = Array.from(trimmed).slice(0, 2).join('')
    const fontSize = Array.from(chars).length === 1
      ? Math.round(size * 0.8)
      : Math.max(10, Math.round(size * 0.62))
    return (
      <span
        className={className}
        style={{ fontSize, fontWeight: 700, lineHeight: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
      >
        {chars}
      </span>
    )
  }
  return <CircleDot size={size} className={className} />
}
