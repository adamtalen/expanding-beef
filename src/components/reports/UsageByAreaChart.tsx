'use client';

import { useMemo } from 'react';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, collectionGroup, query } from 'firebase/firestore';
import type { Transaction, Tool } from '@/lib/types';

import { Bar, BarChart, CartesianGrid, XAxis, YAxis, ResponsiveContainer } from 'recharts';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export default function UsageByAreaChart() {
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

  const chartData = useMemo(() => {
    if (!transactions || !marketplaceTools) return [];

    const allTools = [...(marketplaceTools || []), ...(personalTools || [])];
    const toolMap = new Map(allTools.map(tool => [tool.id, tool]));
    const areaCounts: { [key: string]: number } = {};

    transactions.forEach(transaction => {
      const tool = toolMap.get(transaction.tool_id);
      if (tool) {
        tool.operations_area.forEach(area => {
          areaCounts[area] = (areaCounts[area] || 0) + 1;
        });
      }
    });

    return Object.entries(areaCounts).map(([area, count]) => ({
      name: area,
      executions: count,
    })).sort((a, b) => b.executions - a.executions);

  }, [transactions, marketplaceTools, personalTools]);
  
  const chartConfig = {
      executions: {
          label: 'Executions',
          color: 'hsl(var(--primary))',
      },
  };

  const formatLabel = (value: string) => {
    if (value === 'human resources') {
      return 'HR';
    }
    return value.charAt(0).toUpperCase() + value.slice(1);
  };


  if (isLoading) {
    return <Skeleton className="h-[450px] w-full" />;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Tool Usage by Operational Area</CardTitle>
        <CardDescription>Total number of tool executions per department.</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 20, right: 20, bottom: 20, left: 0 }}>
                    <CartesianGrid vertical={false} />
                    <XAxis 
                        dataKey="name"
                        tickLine={false}
                        tickMargin={10}
                        axisLine={false}
                        interval={0}
                        tickFormatter={formatLabel}
                        style={{ textTransform: 'capitalize', fontSize: '11px' }}
                    />
                    <YAxis />
                    <ChartTooltip
                        cursor={false}
                        content={<ChartTooltipContent indicator="dot" />}
                    />
                    <Bar dataKey="executions" fill="var(--color-executions)" radius={4} />
                </BarChart>
            </ResponsiveContainer>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
