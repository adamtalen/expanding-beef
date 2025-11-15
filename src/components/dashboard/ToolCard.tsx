import Link from 'next/link';
import { Star, Coins } from 'lucide-react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { Tool } from '@/lib/types';
import { getIcon } from '@/lib/get-icon';

interface ToolCardProps {
  tool: Tool;
}

export function ToolCard({ tool }: ToolCardProps) {
  const Icon = getIcon(tool.iconName);
  return (
    <Link href={`/tool/${tool.id}`} className="group block">
      <Card className="h-full flex flex-col transition-all duration-300 ease-in-out group-hover:shadow-xl group-hover:border-primary/50 group-hover:-translate-y-1">
        <CardHeader className="flex-row items-start gap-4 space-y-0">
          <div className="bg-primary/10 p-3 rounded-lg">
            {Icon ? <Icon className="h-6 w-6 text-primary" /> : null}
          </div>
          <div className="flex-1">
            <CardTitle className="text-lg font-headline">{tool.name}</CardTitle>
            <div className="flex items-center gap-2 mt-1">
              <div className="flex items-center gap-0.5">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`h-4 w-4 ${i < Math.round(tool.rating) ? 'text-amber-400 fill-amber-400' : 'text-muted-foreground/50'}`}
                  />
                ))}
              </div>
              <span className="text-sm text-muted-foreground">{tool.rating.toFixed(1)}</span>
            </div>
          </div>
        </CardHeader>
        <CardContent className="flex-grow">
          <CardDescription>{tool.description}</CardDescription>
        </CardContent>
        <CardFooter className="flex justify-between items-center">
          <Badge variant="secondary">{tool.category}</Badge>
          <div className="flex items-center gap-1.5">
            <Coins className="h-4 w-4 text-amber-500" />
            <span className="text-sm font-semibold text-foreground">{tool.price} Credits</span>
          </div>
        </CardFooter>
      </Card>
    </Link>
  );
}
