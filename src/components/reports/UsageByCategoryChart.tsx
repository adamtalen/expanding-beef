'use client';

import { useMemo } from 'react';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, collectionGroup, query } from 'firebase/firestore';
import type { Transaction, Tool, ToolCategory } from '@/lib/types';

import { Pie, PieChart, ResponsiveContainer } from 'recharts';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from '@/components/ui/chart';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

const formatCategoryName = (category: string) => {
    if (category === 'ChatGPT') return 'ChatGPT';
    return category.replace(/([A-Z])/g, ' $1').trim();
};

export default function UsageByCategoryChart() {
  const firestore = useFirestore();

  const transactionsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collectionGroup(firestore, 'transactions'));
  }, [firestore]);

  const toolsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'tools'));
  }, [firestore]);

  const personalToolsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'personal-tools'));
  }, [firestore]);

  const { data: transactions, isLoading: isLoadingTransactions } = useCollection<Transaction>(transactionsQuery);
  const { data: marketplaceTools, isLoading: isLoadingTools } = useCollection<Tool>(toolsQuery);
  const { data: personalTools, isLoading: isLoadingPersonalTools } = useCollection<Tool>(personalToolsQuery);
  
  const isLoading = isLoadingTransactions || isLoadingTools || isLoadingPersonalTools;

  const { chartData, chartConfig } = useMemo(() => {
    if (!transactions || !marketplaceTools) return { chartData: [], chartConfig: {} };

    const allTools = [...(marketplaceTools || []), ...(personalTools || [])];
    const toolMap = new Map(allTools.map(tool => [tool.id, tool]));
    const categoryCounts: { [key in ToolCategory | 'Personal']?: number } = {};

    transactions.forEach(transaction => {
      const tool = toolMap.get(transaction.tool_id);
      if (tool) {
        const category = tool.category || 'Personal';
        categoryCounts[category] = (categoryCounts[category] || 0) + 1;
      }
    });
    
    const data = Object.entries(categoryCounts)
        .map(([category, count]) => ({
            name: formatCategoryName(category),
            executions: count,
            fill: `var(--color-${category})`,
        }))
        .sort((a, b) => b.executions - a.executions);

    const config = data.reduce((acc, item, index) => {
        const categoryKey = item.name.replace(/\s+/g, '');
        acc[categoryKey] = {
            label: item.name,
            color: `hsl(var(--chart-${(index % 5) + 1}))`,
        };
        return acc;
    }, {} as any);
    
    // Remap fill colors based on generated config
    const finalChartData = data.map(item => ({
        ...item,
        fill: `var(--color-${item.name.replace(/\s+/g, '')})`
    }));

    return { chartData: finalChartData, chartConfig: config };

  }, [transactions, marketplaceTools, personalTools]);

  if (isLoading) {
    return <Skeleton className="h-[450px] w-full" />;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Usage by Tool Category</CardTitle>
        <CardDescription>Breakdown of tool executions by their primary function.</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                    <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                    <Pie
                        data={chartData}
                        dataKey="executions"
                        nameKey="name"
                        innerRadius={60}
                        strokeWidth={5}
                    />
                    <ChartLegend
                        content={<ChartLegendContent nameKey="name" />}
                        className="-translate-y-2 flex-wrap gap-2 [&>*]:basis-1/4 [&>*]:justify-center"
                    />
                </PieChart>
            </ResponsiveContainer>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
