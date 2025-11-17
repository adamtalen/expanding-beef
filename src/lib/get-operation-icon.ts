
'use client';

import { Landmark, TrendingUp, Megaphone, Cog, Truck, Users, LucideProps } from 'lucide-react';
import type { ForwardRefExoticComponent, RefAttributes } from 'react';
import type { OperationsArea } from './types';

const operationIcons: Record<OperationsArea, ForwardRefExoticComponent<Omit<LucideProps, "ref"> & RefAttributes<SVGSVGElement>>> = {
  finance: Landmark,
  sales: TrendingUp,
  marketing: Megaphone,
  engineering: Cog,
  delivery: Truck,
  'human-resources': Users,
};

export function getOperationIcon(area: OperationsArea) {
  return operationIcons[area];
}
