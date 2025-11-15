import { Bot, ScanEye, Code, FileText, LucideProps } from 'lucide-react';
import type { ForwardRefExoticComponent, RefAttributes } from 'react';

const icons: { [key: string]: ForwardRefExoticComponent<Omit<LucideProps, "ref"> & RefAttributes<SVGSVGElement>> } = {
  Bot,
  ScanEye,
  Code,
  FileText,
};

export function getIcon(iconName: string) {
  return icons[iconName];
}
