
import { Bot, ScanEye, Code, FileText, UserSearch, LucideProps } from 'lucide-react';
import type { ForwardRefExoticComponent, RefAttributes } from 'react';

const icons: { [key: string]: ForwardRefExoticComponent<Omit<LucideProps, "ref"> & RefAttributes<SVGSVGElement>> } = {
  Bot,
  ScanEye,
  Code,
  FileText,
  UserSearch,
};

export function getIcon(iconName: string) {
  return icons[iconName];
}
