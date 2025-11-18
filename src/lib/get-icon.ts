
import { Bot, ScanEye, Code, FileText, UserSearch, FileScan, Server, BrainCircuit, MessageSquare, LucideProps } from 'lucide-react';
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
};

export function getIcon(iconName: string) {
  return icons[iconName];
}

    