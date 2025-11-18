
import { Bot, ScanEye, Code, FileText, UserSearch, FileScan, Server, BrainCircuit, MessageSquare, MailPlus, Megaphone, UserPlus, Lightbulb, UploadCloud, LucideProps } from 'lucide-react';
import type { ForwardRefExoticComponent, RefAttributes } from 'react';

const icons: { [key: string]: ForwardRefExoticComponent<Omit<LucideProps, "ref"> & RefAttributes<SVGSVGElement>> } = {
  Bot,
  ScanEye,
  Code,
  FileText,
  UserSearch,
  FileScan,
  Server,
  BrainCircuit,
  MessageSquare,
  MailPlus,
  Megaphone,
  UserPlus,
  Lightbulb,
  UploadCloud,
};

export function getIcon(iconName: string) {
  return icons[iconName];
}

    