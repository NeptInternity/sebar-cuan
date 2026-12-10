import type { CSSProperties, SVGProps } from "react";
import {
  ArrowDown as ArrowDownIcon,
  ArrowLeft as ArrowLeftIcon,
  ArrowRight as ArrowRightIcon,
  ArrowUp as ArrowUpIcon,
  ArrowUpRight as ArrowUpRightIcon,
  BadgeCheck as BadgeCheckIcon,
  Bell as BellIcon,
  Bookmark as BookmarkIcon,
  BookmarkCheck as BookmarkCheckIcon,
  Calendar as CalendarIcon,
  CalendarCheck as CalendarCheckIcon,
  CalendarClock as CalendarClockIcon,
  Check as CheckIcon,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
  CircleAlert as CircleAlertIcon,
  CircleCheck as CircleCheckIcon,
  CircleHelp as CircleHelpIcon,
  Clapperboard as ClapperboardIcon,
  Clock as ClockIcon,
  CloudUpload as CloudUploadIcon,
  Copy as CopyIcon,
  DatabaseZap as DatabaseZapIcon,
  Download as DownloadIcon,
  ExternalLink as ExternalLinkIcon,
  Eye as EyeIcon,
  EyeOff as EyeOffIcon,
  FileVideo as FileVideoIcon,
  FlaskConical as FlaskConicalIcon,
  Gauge as GaugeIcon,
  HardDrive as HardDriveIcon,
  History as HistoryIcon,
  Image as ImageIcon,
  Info as InfoIcon,
  Link as LinkIcon,
  Link2 as Link2Icon,
  ListOrdered as ListOrderedIcon,
  Lock as LockIcon,
  LogIn as LogInIcon,
  LogOut as LogOutIcon,
  MailCheck as MailCheckIcon,
  MousePointerClick as MousePointerClickIcon,
  Play as PlayIcon,
  Plug as PlugIcon,
  Plus as PlusIcon,
  RefreshCw as RefreshCwIcon,
  RotateCw as RotateCwIcon,
  Save as SaveIcon,
  ScrollText as ScrollTextIcon,
  Search as SearchIcon,
  Send as SendIcon,
  Settings as SettingsIcon,
  Shield as ShieldIcon,
  ShieldCheck as ShieldCheckIcon,
  ShoppingBag as ShoppingBagIcon,
  Smartphone as SmartphoneIcon,
  Sparkles as SparklesIcon,
  Star as StarIcon,
  Timer as TimerIcon,
  Trash2 as Trash2Icon,
  TriangleAlert as TriangleAlertIcon,
  Trophy as TrophyIcon,
  Type as TypeIcon,
  Upload as UploadIcon,
  User as UserIcon,
  UserCheck as UserCheckIcon,
  WandSparkles as WandSparklesIcon,
  Webhook as WebhookIcon,
  X as XIcon,
  type LucideIcon,
} from "lucide-react";

// Maps the icon names used by the DesainPakeAI prototype ("lucide:search")
// to bundled lucide-react components, so no icon CDN is needed at runtime.
const LUCIDE: Record<string, LucideIcon> = {
  "lucide:arrow-down": ArrowDownIcon,
  "lucide:arrow-left": ArrowLeftIcon,
  "lucide:arrow-right": ArrowRightIcon,
  "lucide:arrow-up": ArrowUpIcon,
  "lucide:arrow-up-right": ArrowUpRightIcon,
  "lucide:badge-check": BadgeCheckIcon,
  "lucide:bell": BellIcon,
  "lucide:bookmark": BookmarkIcon,
  "lucide:bookmark-check": BookmarkCheckIcon,
  "lucide:calendar": CalendarIcon,
  "lucide:calendar-check": CalendarCheckIcon,
  "lucide:calendar-clock": CalendarClockIcon,
  "lucide:check": CheckIcon,
  "lucide:chevron-left": ChevronLeftIcon,
  "lucide:chevron-right": ChevronRightIcon,
  "lucide:circle-alert": CircleAlertIcon,
  "lucide:circle-check": CircleCheckIcon,
  "lucide:circle-help": CircleHelpIcon,
  "lucide:clapperboard": ClapperboardIcon,
  "lucide:clock": ClockIcon,
  "lucide:cloud-upload": CloudUploadIcon,
  "lucide:copy": CopyIcon,
  "lucide:database-zap": DatabaseZapIcon,
  "lucide:download": DownloadIcon,
  "lucide:external-link": ExternalLinkIcon,
  "lucide:eye": EyeIcon,
  "lucide:eye-off": EyeOffIcon,
  "lucide:file-video": FileVideoIcon,
  "lucide:flask-conical": FlaskConicalIcon,
  "lucide:gauge": GaugeIcon,
  "lucide:hard-drive": HardDriveIcon,
  "lucide:history": HistoryIcon,
  "lucide:image": ImageIcon,
  "lucide:info": InfoIcon,
  "lucide:link": LinkIcon,
  "lucide:link-2": Link2Icon,
  "lucide:list-ordered": ListOrderedIcon,
  "lucide:lock": LockIcon,
  "lucide:log-in": LogInIcon,
  "lucide:log-out": LogOutIcon,
  "lucide:mail-check": MailCheckIcon,
  "lucide:mouse-pointer-click": MousePointerClickIcon,
  "lucide:play": PlayIcon,
  "lucide:plug": PlugIcon,
  "lucide:plus": PlusIcon,
  "lucide:refresh-cw": RefreshCwIcon,
  "lucide:rotate-cw": RotateCwIcon,
  "lucide:save": SaveIcon,
  "lucide:scroll-text": ScrollTextIcon,
  "lucide:search": SearchIcon,
  "lucide:send": SendIcon,
  "lucide:settings": SettingsIcon,
  "lucide:shield": ShieldIcon,
  "lucide:shield-check": ShieldCheckIcon,
  "lucide:shopping-bag": ShoppingBagIcon,
  "lucide:smartphone": SmartphoneIcon,
  "lucide:sparkles": SparklesIcon,
  "lucide:star": StarIcon,
  "lucide:timer": TimerIcon,
  "lucide:trash-2": Trash2Icon,
  "lucide:triangle-alert": TriangleAlertIcon,
  "lucide:trophy": TrophyIcon,
  "lucide:type": TypeIcon,
  "lucide:upload": UploadIcon,
  "lucide:user": UserIcon,
  "lucide:user-check": UserCheckIcon,
  "lucide:wand-sparkles": WandSparklesIcon,
  "lucide:webhook": WebhookIcon,
  "lucide:x": XIcon,
};

type BrandProps = SVGProps<SVGSVGElement>;

// Brand marks are drawn inline because lucide no longer ships brand logos.
const BRANDS: Record<string, (props: BrandProps) => React.ReactElement> = {
  "mdi:instagram": (props) => (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2m-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6m9.65 1.5a1.25 1.25 0 0 1 1.25 1.25A1.25 1.25 0 0 1 17.25 8 1.25 1.25 0 0 1 16 6.75a1.25 1.25 0 0 1 1.25-1.25M12 7a5 5 0 0 1 5 5 5 5 0 0 1-5 5 5 5 0 0 1-5-5 5 5 0 0 1 5-5m0 2a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3Z" />
    </svg>
  ),
  "mdi:facebook": (props) => (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M12 2.04c-5.5 0-10 4.49-10 10.02 0 5 3.66 9.15 8.44 9.9v-7H7.9v-2.9h2.54V9.85c0-2.51 1.49-3.89 3.78-3.89 1.09 0 2.23.19 2.23.19v2.47h-1.26c-1.24 0-1.63.77-1.63 1.56v1.88h2.78l-.45 2.9h-2.33v7a10 10 0 0 0 8.44-9.9c0-5.53-4.5-10.02-10-10.02Z" />
    </svg>
  ),
  "simple-icons:threads": (props) => (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M12.19 24h-.01c-3.58-.02-6.33-1.2-8.18-3.51C2.36 18.44 1.51 15.59 1.48 12v-.02c.03-3.59.88-6.43 2.52-8.48C5.86 1.2 8.61.02 12.18 0h.02c2.74.02 5.03.72 6.81 2.09 1.67 1.29 2.85 3.12 3.5 5.45l-2.04.57c-1.1-3.95-3.9-5.97-8.29-6-2.9.02-5.09.93-6.52 2.71C4.32 6.48 3.63 8.9 3.6 12c.03 3.1.72 5.52 2.06 7.18 1.43 1.79 3.63 2.7 6.52 2.72 2.61-.02 4.34-.63 5.77-2.04 1.64-1.6 1.61-3.57 1.08-4.77-.31-.71-.87-1.3-1.63-1.75-.19 1.34-.62 2.43-1.28 3.25-.88 1.1-2.13 1.7-3.72 1.78-1.2.07-2.36-.22-3.26-.8a3.86 3.86 0 0 1-1.78-3.08c-.1-1.91 1.42-3.49 3.86-3.68 1-.08 1.93-.04 2.8.1-.12-.71-.36-1.28-.71-1.68-.49-.56-1.25-.85-2.25-.85h-.03c-.8 0-1.89.22-2.58 1.25L6.97 7.43c.94-1.39 2.47-2.16 4.31-2.16h.04c3.07.02 4.9 1.9 5.08 5.18.1.04.21.09.31.14 1.43.67 2.48 1.69 3.03 2.94.77 1.75.84 4.59-1.47 6.86-1.77 1.73-3.91 2.51-6.94 2.53h-.01Zm.96-11.69c-.23 0-.46 0-.7.02-1.74.1-2.83.9-2.77 2.03.07 1.19 1.38 1.75 2.65 1.68 1.16-.06 2.68-.52 2.94-3.54-.65-.13-1.36-.2-2.12-.2Z" />
    </svg>
  ),
};

type IconProps = Omit<SVGProps<SVGSVGElement>, "ref"> & {
  icon: string;
  style?: CSSProperties;
};

export function Icon({ icon, className, ...rest }: IconProps) {
  const classes = className ? `ico ${className}` : "ico";
  const Brand = BRANDS[icon];
  if (Brand) return <Brand className={classes} {...rest} />;
  const Lucide = LUCIDE[icon];
  if (!Lucide) return null;
  return <Lucide className={classes} {...rest} />;
}
