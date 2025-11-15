import type { LucideProps } from 'lucide-react';
import type { ForwardRefExoticComponent, RefAttributes } from 'react';
import type { User as FirebaseUser } from 'firebase/auth';

export type ToolCategory = 'Text Generation' | 'Image Analysis' | 'Code Helper' | 'Content Summarization';

export type Tool = {
  id: string;
  name: string;
  description: string;
  longDescription: string;
  category: ToolCategory;
  price: number; // in credits
  rating: number; // 1-5
  icon: ForwardRefExoticComponent<Omit<LucideProps, "ref"> & RefAttributes<SVGSVGElement>>;
  apiDetails: string; // For the validation AI
  placeholder: string; // Placeholder for input
};

export interface User extends FirebaseUser {
  // You can add custom user properties here
}
