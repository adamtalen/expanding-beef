
'use client';

import { useMemo } from 'react';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collectionGroup, query } from 'firebase/firestore';
import type { Transaction } from '@/lib/types';

import { Line, LineChart, CartesianGrid, XAxis, YAxis, ResponsiveContainer } from 'recharts';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export default function UsageOverTimeChart() {
  const firestore = useFirestore();

  const transactionsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collectionGroup(firestore, 'transactions'));
  }, [firestore]);

  const { data: transactions, isLoading } = useCollection<Transaction>(transactionsQuery);

  const chartData = useMemo(() => {
    if (!transactions) return [];

    const monthlyCounts: { [key: string]: number } = {};
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    
    // Initialize months from May to Nov 2025
    for (let i = 4; i <= 10; i++) { // 4 = May, 10 = November
        const monthKey = `2025-${i < 9 ? '0' : ''}${i + 1}`; // e.g., 2025-05
        monthlyCounts[monthKey] = 0;
    }

    const startDate = new Date('2025-05-01T00:00:00Z');

    transactions.forEach(transaction => {
      const transactionDate = new Date(transaction.created_at);
      if (transactionDate >= startDate) {
        const year = transactionDate.getFullYear();
        const month = transactionDate.getMonth();
        const monthKey = `${year}-${month < 9 ? '0' : ''}${month + 1}`;
        
        if (monthlyCounts.hasOwnProperty(monthKey)) {
            monthlyCounts[monthKey]++;
        }
      }
    });

    return Object.entries(monthlyCounts).map(([monthKey, count]) => {
        const [year, monthNum] = monthKey.split('-');
        return {
            name: `${monthNames[parseInt(monthNum) - 1]} ${year}`,
            executions: count,
        }
    }).sort((a,b) => {
        const dateA = new Date(a.name);
        const dateB = new Date(b.name);
        return dateA.getTime() - dateB.getTime();
    });

  }, [transactions]);
  
  const chartConfig = {
      executions: {
          label: 'Executions',
          color: 'hsl(var(--primary))',
      },
  };

  if (isLoading) {
    return <Skeleton className="h-[450px] w-full" />;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Tool Usage Over Time</CardTitle>
        <CardDescription>Total tool executions per month, starting from May 2025.</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 20, right: 40, bottom: 20, left: 10 }}>
                    <CartesianGrid vertical={false} />
                    <XAxis 
                        dataKey="name"
                        tickLine={false}
                        tickMargin={10}
                        axisLine={false}
                        interval={0}
                        angle={-45}
                        textAnchor="end"
                        style={{ fontSize: '12px' }}
                    />
                    <YAxis />
                    <ChartTooltip
                        cursor={true}
                        content={<ChartTooltipContent indicator="dot" />}
                    />
                    <Line
                        dataKey="executions"
                        type="monotone"
                        stroke="var(--color-executions)"
                        strokeWidth={2}
                        dot={{
                            fill: "var(--color-executions)",
                        }}
                        activeDot={{
                            r: 6,
                        }}
                    />
                </LineChart>
            </ResponsiveContainer>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
