import {
  Armchair,
  Cpu,
  Flame,
  Hammer,
  Lamp,
  Sofa,
  Tag,
  Trees,
  UtensilsCrossed,
  type LucideIcon,
} from 'lucide-react';

export interface CategoryIconTheme {
  Icon: LucideIcon;
  bg: string;
  fg: string;
  border: string;
}

export function getCategoryIconTheme(slug: string): CategoryIconTheme {
  switch (slug) {
    case 'tuinmeubelen':
      return {
        Icon: Armchair,
        bg: 'bg-[#ECFDF5]',
        fg: 'text-[#047857]',
        border: 'border-[#A7F3D0]/70',
      };
    case 'gereedschap-klussen':
      return {
        Icon: Hammer,
        bg: 'bg-[#FFF7ED]',
        fg: 'text-[#C2410C]',
        border: 'border-[#FED7AA]/80',
      };
    case 'barbecues-buiten':
      return {
        Icon: Flame,
        bg: 'bg-[#FEF2F2]',
        fg: 'text-[#B91C1C]',
        border: 'border-[#FECACA]/80',
      };
    case 'verlichting':
      return {
        Icon: Lamp,
        bg: 'bg-[#FEFCE8]',
        fg: 'text-[#A16207]',
        border: 'border-[#FEF08A]',
      };
    case 'wonen-meubels':
      return {
        Icon: Sofa,
        bg: 'bg-[#EFF6FF]',
        fg: 'text-[#0A3761]',
        border: 'border-[#BFDBFE]',
      };
    case 'keuken-huishouden':
      return {
        Icon: UtensilsCrossed,
        bg: 'bg-[#F0F9FF]',
        fg: 'text-[#0369A1]',
        border: 'border-[#BAE6FD]',
      };
    case 'smart-home-energie':
      return {
        Icon: Cpu,
        bg: 'bg-[#ECFDF5]',
        fg: 'text-[#0F766E]',
        border: 'border-[#99F6E4]',
      };
    case 'tuinhuisjes-buitenleven':
      return {
        Icon: Trees,
        bg: 'bg-[#F0FDF4]',
        fg: 'text-[#15803D]',
        border: 'border-[#BBF7D0]',
      };
    default:
      return {
        Icon: Tag,
        bg: 'bg-[#F1F5F9]',
        fg: 'text-[#0A3761]',
        border: 'border-[#E2E8F0]',
      };
  }
}
