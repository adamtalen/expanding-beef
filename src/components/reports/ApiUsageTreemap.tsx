
'use client';

import { useMemo } from 'react';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, collectionGroup, query } from 'firebase/firestore';
import type { Transaction, Tool } from '@/lib/types';
import type { TimeRange } from '@/app/reports/page';

import { Treemap, ResponsiveContainer, Tooltip, Cell } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

interface ApiUsageTreemapProps {
    timeRange: TimeRange;
}

const COLORS = [
  '#8884d8', '#82ca9d', '#ffc658', '#ff8042', '#0088fe', '#00c49f',
  '#ffbb28', '#ff82a9', '#d0ed57', '#a4de6c', '#8dd1e1', '#83a6ed',
  '#f4a261', '#e76f51', '#2a9d8f', '#264653', '#e9c46a'
];

// Custom Tooltip for Treemap
const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="p-2 border rounded-md bg-background/80 backdrop-blur-sm shadow-lg">
        <p className="font-semibold">{data.name}</p>
        <p className="text-sm text-muted-foreground">Executions: {data.executions.toLocaleString()}</p>
      </div>
    );
  }
  return null;
};


export default function ApiUsageTreemap({ timeRange }: ApiUsageTreemapProps) {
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
    if (isLoading || !transactions || !marketplaceTools) return [];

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
    const apiCounts: { [key: string]: number } = {};

    filteredTransactions.forEach(transaction => {
      const tool = toolMap.get(transaction.tool_id);
      if (tool && tool.apiProvider) {
        apiCounts[tool.apiProvider] = (apiCounts[tool.apiProvider] || 0) + 1;
      }
    });

    return Object.entries(apiCounts).map(([api, count], index) => ({
      name: api,
      executions: count,
      fill: COLORS[index % COLORS.length],
    })).sort((a, b) => b.executions - a.executions);

  }, [transactions, marketplaceTools, personalTools, timeRange, isLoading]);

  if (isLoading) {
    return <Skeleton className="h-[450px] w-full" />;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>API Usage Overview</CardTitle>
        <CardDescription>Executions by underlying API provider.</CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={350}>
            <Treemap
                data={chartData}
                dataKey="executions"
                ratio={4 / 3}
                stroke="#fff"
                fill="#8884d8"
                isAnimationActive={true}
            >
                <Tooltip content={<CustomTooltip />} />
                {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
            </Treemap>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
