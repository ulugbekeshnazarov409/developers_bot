/**
 * Icon system — Lucide via react-icons (`react-icons/lu`).
 * One module owns every glyph choice; components import semantic names from here.
 * `*Fill` names are the active/selected state: nav glyphs get a heavier stroke, toggles (like, bookmark, star) a solid fill.
 */
import type { IconBaseProps, IconType } from "react-icons";
import {
  LuActivity, LuArrowDown, LuArrowLeft, LuArrowRight, LuArrowUp, LuAtSign, LuBadgeCheck, LuBell, LuBold, LuBookOpen, LuBookmark, LuBot, LuBrain, LuBriefcase, LuBug, LuCalendarDays, LuCheck, LuCheckCheck, LuChevronDown, LuChevronLeft, LuChevronRight, LuChevronUp, LuChevronsUpDown, LuCircleAlert, LuCircleCheck, LuCircleHelp, LuCircleUserRound, LuClipboardCopy, LuClock, LuCode, LuCommand, LuCompass, LuCopy, LuCornerDownLeft, LuCpu, LuCrosshair, LuCrown, LuDatabase, LuEllipsis, LuEraser, LuExternalLink, LuEye, LuFileCode, LuFileText, LuGlobe, LuGraduationCap, LuHash, LuHeading, LuHeading1, LuHeading2, LuHeading3, LuHeart, LuHistory, LuHouse, LuImage, LuInfo, LuItalic, LuLanguages, LuLifeBuoy, LuLayers, LuLink2, LuLink2Off, LuList, LuListChecks, LuListOrdered, LuLoaderCircle, LuLogOut, LuMapPin, LuMessageCircle, LuMessageSquare, LuMessageSquarePlus, LuMessagesSquare, LuMinus, LuMonitor, LuMoon, LuOctagonX, LuPalette, LuPanelLeft, LuPencil, LuPhone, LuPlus, LuQuote, LuRedo2, LuRefreshCw, LuRocket, LuRotateCcw, LuSearch, LuSearchCode, LuSend, LuServer, LuSettings, LuShare2, LuShieldCheck, LuSmartphone, LuSmile, LuSquare, LuSquareCode, LuStar, LuStrikethrough, LuSun, LuTable, LuTextSelect, LuTrash2, LuTrendingUp, LuTriangleAlert, LuType, LuUndo2, LuUserPen, LuUserPlus, LuUsers, LuVibrate, LuWandSparkles, LuWifiOff, LuX, LuZap,
} from "react-icons/lu";

export type { IconType as LucideIcon, IconType } from "react-icons";

const heavy = (I: IconType): IconType => { const C = (p: IconBaseProps) => <I strokeWidth={2.6} {...p} />; C.displayName = `${I.name}Heavy`; return C; };
const solid = (I: IconType): IconType => { const C = (p: IconBaseProps) => <I fill="currentColor" {...p} />; C.displayName = `${I.name}Solid`; return C; };

export {
  LuCircleAlert as AlertCircle,
  LuArrowDown as ArrowDown,
  LuArrowLeft as ArrowLeft,
  LuArrowUp as ArrowUp,
  LuAtSign as AtSign,
  LuBadgeCheck as BadgeCheck,
  LuBell as Bell,
  LuBold as Bold,
  LuBookOpen as BookOpen,
  LuBookmark as Bookmark,
  LuBot as Bot,
  LuBrain as Brain,
  LuBriefcase as Briefcase,
  LuBug as Bug,
  LuCalendarDays as CalendarDays,
  LuCheck as Check,
  LuCheckCheck as CheckCheck,
  LuCircleCheck as CheckCircle2,
  LuChevronDown as ChevronDown,
  LuChevronRight as ChevronRight,
  LuChevronsUpDown as ChevronsUpDown,
  LuClipboardCopy as ClipboardCopy,
  LuClock as Clock,
  LuCode as Code,
  LuSquareCode as Code2,
  LuCompass as Compass,
  LuCopy as Copy,
  LuCpu as Cpu,
  LuCrown as Crown,
  LuDatabase as Database,
  LuEllipsis as Ellipsis,
  LuEraser as Eraser,
  LuExternalLink as ExternalLink,
  LuEye as Eye,
  LuFileCode as FileCode,
  LuFileText as FileText,
  LuGlobe as Globe,
  LuGraduationCap as GraduationCap,
  LuHash as Hash,
  LuHeading as Heading,
  LuHeading1 as Heading1,
  LuHeading2 as Heading2,
  LuHeading3 as Heading3,
  LuHeart as Heart,
  LuCircleHelp as HelpCircle,
  LuHistory as History,
  LuHouse as Home,
  LuImage as Image,
  LuInfo as Info,
  LuItalic as Italic,
  LuLanguages as Languages,
  LuLayers as Layers,
  LuLifeBuoy as LifeBuoy,
  LuLink2 as Link2,
  LuLink2Off as Link2Off,
  LuList as List,
  LuListChecks as ListChecks,
  LuListOrdered as ListOrdered,
  LuLoaderCircle as Loader2,
  LuLogOut as LogOut,
  LuMapPin as MapPin,
  LuMessageCircle as MessageCircle,
  LuMessageSquare as MessageSquare,
  LuMessageSquarePlus as MessageSquarePlus,
  LuMessagesSquare as MessagesSquare,
  LuMinus as Minus,
  LuMoon as Moon,
  LuEllipsis as MoreHorizontal,
  LuPalette as Palette,
  LuPencil as Pencil,
  LuPlus as Plus,
  LuQuote as Quote,
  LuRedo2 as Redo2,
  LuRefreshCw as RefreshCw,
  LuRocket as Rocket,
  LuRotateCcw as RotateCcw,
  LuSearch as Search,
  LuSearchCode as SearchCode,
  LuSend as Send,
  LuServer as Server,
  LuSettings as Settings,
  LuShare2 as Share2,
  LuShieldCheck as ShieldCheck,
  LuPhone as Phone,
  LuCrosshair as Crosshair,
  LuSmartphone as Smartphone,
  LuSmile as Smile,
  LuSquare as Square,
  LuStar as Star,
  LuStrikethrough as Strikethrough,
  LuTable as Table,
  LuTextSelect as TextSelect,
  LuTrash2 as Trash2,
  LuType as Type,
  LuUndo2 as Undo2,
  LuUserPen as UserPen,
  LuUserPlus as UserPlus,
  LuCircleUserRound as UserRound,
  LuUsers as Users,
  LuVibrate as Vibrate,
  LuWandSparkles as Wand2,
  LuWifiOff as WifiOff,
  LuX as X,
  LuZap as Zap,
  LuPlus as PlusBold,
  LuCheck as CheckIcon,
  LuChevronDown as ChevronDownIcon,
  LuChevronLeft as ChevronLeftIcon,
  LuChevronRight as ChevronRightIcon,
  LuChevronUp as ChevronUpIcon,
  LuCircleCheck as CircleCheckIcon,
  LuInfo as InfoIcon,
  LuLoaderCircle as Loader2Icon,
  LuMinus as MinusIcon,
  LuEllipsis as MoreHorizontalIcon,
  LuOctagonX as OctagonXIcon,
  LuPanelLeft as PanelLeftIcon,
  LuSearch as SearchIcon,
  LuTriangleAlert as TriangleAlertIcon,
  LuX as XIcon,
  LuSun as Sun,
  LuMonitor as Monitor,
  LuCommand as Command,
  LuTrendingUp as TrendingUp,
  LuActivity as Activity,
  LuArrowRight as ArrowRight,
  LuPanelLeft as PanelLeft,
  LuCornerDownLeft as CornerDownLeft,
};

export const HomeFill = heavy(LuHouse);
export const CompassFill = heavy(LuCompass);
export const HashFill = heavy(LuHash);
export const MessagesSquareFill = heavy(LuMessagesSquare);
export const CalendarDaysFill = heavy(LuCalendarDays);
export const UsersFill = heavy(LuUsers);
export const BellFill = heavy(LuBell);
export const BotFill = heavy(LuBot);
export const UserRoundFill = heavy(LuCircleUserRound);
export const SettingsFill = heavy(LuSettings);
export const BookmarkFill = solid(LuBookmark);
export const HeartFill = solid(LuHeart);
export const StarFill = solid(LuStar);
export const BadgeCheckFill = solid(LuBadgeCheck);
export const MessageSquareFill = solid(LuMessageSquare);
