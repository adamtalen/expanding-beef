
'use client';

import { useMemo } from 'react';
import { Treemap, ResponsiveContainer, Tooltip, Cell } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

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

// Hardcoded demo data as requested
const MOCK_API_USAGE_DATA = [
  { name: 'OpenAI', executions: 420 },
  { name: 'Google Gemini', executions: 310 },
  { name: 'Anthropic - Claude', executions: 180 },
  { name: 'Google Workplace', executions: 150 },
  { name: 'LinkedIn', executions: 120 },
  { name: 'OCR', executions: 95 },
  { name: 'Apify', executions: 70 },
  { name: 'SalesForce', executions: 55 },
  { name: 'Google Studio', executions: 40 },
  { name: 'Microsoft Teams', executions: 30 },
  { name: 'Slack', executions: 25 },
  { name: 'Airtable', executions: 20 },
  { name: 'ElevenLabs', executions: 15 },
  { name: 'Tavily', executions: 12 },
  { name: 'Meta (Instagram)', executions: 9 },
];

const COLORS = [
  '#8884d8', '#82ca9d', '#ffc658', '#ff8042', '#0088fe', '#00c49f',
  '#ffbb28', '#ff82a9', '#d0ed57', '#a4de6c', '#8dd1e1', '#83a6ed',
  '#f4a261', '#e76f51', '#2a9d8f', '#264653', '#e9c46a'
];

export default function ApiUsageTreemap() {

  const chartData = useMemo(() => {
    return MOCK_API_USAGE_DATA.map((item, index) => ({
        ...item,
        fill: COLORS[index % COLORS.length],
    }));
  }, []);


  return (
    <Card>
      <CardHeader>
        <CardTitle>API Usage Overview</CardTitle>
        <CardDescription>A snapshot of recent executions by underlying API provider.</CardDescription>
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
