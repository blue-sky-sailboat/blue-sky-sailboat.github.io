import {
  ArrowRight,
  ArrowUp,
  BookOpen,
  Building2,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Info,
  MessageCircle,
  MessagesSquare,
  Search,
  ShieldCheck,
  Users,
  Wallet,
  X,
  Megaphone,
  LayoutGrid,
  PenLine,
  LogIn,
} from "lucide-react";
const icons = {
  arrow: ArrowRight,
  up: ArrowUp,
  book: BookOpen,
  building: Building2,
  next: ChevronRight,
  back: ChevronLeft,
  graduation: GraduationCap,
  info: Info,
  comment: MessageCircle,
  messages: MessagesSquare,
  search: Search,
  shield: ShieldCheck,
  users: Users,
  wallet: Wallet,
  close: X,
  notice: Megaphone,
  grid: LayoutGrid,
  write: PenLine,
  login: LogIn,
};
export type IconName = keyof typeof icons;
export function Icon({
  name,
  size = 18,
  ...rest
}: {
  name: IconName;
  size?: number;
  className?: string;
}) {
  const Component = icons[name];
  return <Component size={size} strokeWidth={1.7} aria-hidden="true" {...rest} />;
}
