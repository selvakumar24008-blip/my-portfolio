import * as React from "react";
import {
  Award,
  Briefcase,
  Code2,
  Cpu,
  Figma,
  Film,
  Globe,
  Github,
  GraduationCap,
  Image as ImageIcon,
  Instagram,
  Layers,
  Layout,
  Linkedin,
  Mail,
  MessageCircle,
  Monitor,
  Palette,
  PenTool,
  Phone,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Terminal,
  Twitter,
  Video,
  Youtube,
  type LucideIcon,
} from "lucide-react";

const ICON_MAP: Record<string, LucideIcon> = {
  Award,
  Briefcase,
  Code2,
  Cpu,
  Figma,
  Film,
  Globe,
  Github,
  GraduationCap,
  Image: ImageIcon,
  Instagram,
  Layers,
  Layout,
  Linkedin,
  Mail,
  MessageCircle,
  Monitor,
  Palette,
  PenTool,
  Phone,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Terminal,
  Twitter,
  Video,
  Youtube,
};

export const AVAILABLE_ICONS = Object.keys(ICON_MAP);

export function DynamicIcon({
  name,
  className,
}: {
  name: string | null | undefined;
  className?: string;
}) {
  const Icon = (name && ICON_MAP[name]) || Sparkles;
  return React.createElement(Icon, { className });
}
