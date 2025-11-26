
'use client';

import { useMemo } from 'react';
import { Treemap, ResponsiveContainer, Tooltip } from 'recharts';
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

// Hardcoded demo data with emphasis on business app integrations
const MOCK_API_USAGE_DATA = [
  { name: 'SalesForce', executions: 450 },
  { name: 'Google Workplace', executions: 420 },
  { name: 'LinkedIn', executions: 380 },
  { name: 'OpenAI', executions: 280 },
  { name: 'Google Gemini', executions: 250 },
  { name: 'Anthropic - Claude', executions: 150 },
  { name: 'Apify', executions: 110 },
  { name: 'OCR', executions: 95 },
  { name: 'MS Teams', executions: 85 },
  { name: 'Slack', executions: 70 },
  { name: 'Airtable', executions: 60 },
  { name: 'Google Studio', executions: 50 },
  { name: 'Tavily', executions: 40 },
  { name: 'ElevenLabs', executions: 30 },
  { name: 'Meta', executions: 25 },
];

const COLORS = [
  '#2a9d8f', '#e9c46a', '#f4a261', '#e76f51', '#8884d8', '#82ca9d', 
  '#ffc658', '#ff8042', '#0088fe', '#00c49f', '#ffbb28', '#d0ed57',
  '#8dd1e1', '#83a6ed', '#a4de6c'
];

// Custom content renderer for the treemap cells
const CustomizedContent = (props: any) => {
    const { depth, x, y, width, height, index, name, executions } = props;
    
    // Only render label if the box is large enough
    const isLargeEnough = width > 50 && height > 25;

    return (
        <g>
            <rect
                x={x}
                y={y}
                width={width}
                height={height}
                style={{
                    fill: COLORS[index % COLORS.length],
                    stroke: '#fff',
                    strokeWidth: 2,
                }}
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


export default function ApiUsageTreemap({ timeRange }: { timeRange: string }) {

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
                aspectRatio={4 / 3}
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
