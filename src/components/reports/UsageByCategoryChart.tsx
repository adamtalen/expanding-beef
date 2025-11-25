
'use client';

import { useMemo } from 'react';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, collectionGroup, query } from 'firebase/firestore';
import type { Transaction, Tool, ToolCategory } from '@/lib/types';
import type { TimeRange } from '@/app/reports/page';

import { Pie, PieChart, ResponsiveContainer, Cell, Legend } from 'recharts';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

interface UsageByCategoryChartProps {
    timeRange: TimeRange;
}

const formatCategoryName = (category: string) => {
    if (category === 'ChatGPT') return 'ChatGPT';
    return category.replace(/([A-Z])/g, ' $1').trim();
};

export default function UsageByCategoryChart({ timeRange }: UsageByCategoryChartProps) {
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
    
    const now = new Date();
    const getTimeLimit = (range: TimeRange): Date => {
        const limit = new Date(now);
        switch (range) {
            case 'day': limit.setDate(now.getDate() - 1); break;
            case 'week': limit.setDate(now.getDate() - 7); break;
            case 'month': limit.setMonth(now.getMonth() - 1); break;
            case 'year': limit.setFullYear(now.getFullYear() - 1); break;
            case 'all': return new Date('2025-05-01T00:00:00Z');
        }
        return limit;
    };
    const timeLimit = getTimeLimit(timeRange);

    const filteredTransactions = transactions.filter(t => new Date(t.created_at) >= timeLimit);

    const allTools = [...(marketplaceTools || []), ...(personalTools || [])];
    const toolMap = new Map(allTools.map(tool => [tool.id, tool]));
    const categoryCounts: { [key in ToolCategory | 'Personal']?: number } = {};

    filteredTransactions.forEach(transaction => {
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
    
    const finalChartData = data.map(item => ({
        ...item,
        fill: config[item.name.replace(/\s+/g, '')]?.color || 'hsl(var(--chart-1))'
    }));

    return { chartData: finalChartData, chartConfig: config };

  }, [transactions, marketplaceTools, personalTools, timeRange]);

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
                    <ChartTooltip 
                        content={<ChartTooltipContent formatter={(value, name) => `${value}`} />} 
                    />
                    <Pie data={chartData} dataKey="executions" nameKey="name" innerRadius={60} strokeWidth={5} label={({ name, executions }) => `${name} ${executions}`}>
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Legend />
                </PieChart>
            </ResponsiveContainer>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

    