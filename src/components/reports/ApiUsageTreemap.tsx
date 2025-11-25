
'use client';

import { useMemo } from 'react';
import { Treemap, ResponsiveContainer, Tooltip, Cell, Rectangle } from 'recharts';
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
  { name: 'MS Teams', executions: 35 },
  { name: 'Slack', executions: 25 },
  { name: 'Airtable', executions: 20 },
  { name: 'ElevenLabs', executions: 15 },
  { name: 'Tavily', executions: 12 },
  { name: 'Meta', executions: 9 },
];

const COLORS = [
  '#8884d8', '#82ca9d', '#ffc658', '#ff8042', '#0088fe', '#00c49f',
  '#ffbb28', '#ff82a9', '#d0ed57', '#a4de6c', '#8dd1e1', '#83a6ed',
  '#f4a261', '#e76f51', '#2a9d8f', '#264653', '#e9c46a'
];

// Custom content renderer for the treemap cells
const CustomizedContent = (props: any) => {
    const { depth, x, y, width, height, index, name, executions } = props;
    
    // Only render label if the box is large enough
    const isLargeEnough = width > 50 && height > 25;

    return (
        <g>
            <Rectangle
                {...props}
                fill={COLORS[index % COLORS.length]}
                stroke="#fff"
            />
            {isLargeEnough && (
                 <text
                    x={x + width / 2}
                    y={y + height / 2}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="#fff"
                    className="text-xs font-medium"
                >
                    {name}
                </text>
            )}
        </g>
    );
};


export default function ApiUsageTreemap() {

  return (
    <Card>
      <CardHeader>
        <CardTitle>API Usage Overview</CardTitle>
        <CardDescription>A snapshot of executions by underlying API provider.</CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={350}>
            <Treemap
                data={MOCK_API_USAGE_DATA}
                dataKey="executions"
                ratio={4 / 3}
                stroke="#fff"
                content={<CustomizedContent />}
            >
                <Tooltip content={<CustomTooltip />} />
            </Treemap>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

