
import { Bot, ScanEye, Code, FileText, UserSearch, FileScan, Server, BrainCircuit, LucideProps } from 'lucide-react';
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
};

export function getIcon(iconName: string) {
  return icons[iconName];
}
