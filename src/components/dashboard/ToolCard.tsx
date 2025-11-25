
import Link from 'next/link';
import { Star } from 'lucide-react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { Tool } from '@/lib/types';
import { getIcon } from '@/lib/get-icon';
import { getOperationIcon } from '@/lib/get-operation-icon';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../ui/tooltip';

interface ToolCardProps {
  tool: Tool;
  isPersonal?: boolean;
}

export function ToolCard({ tool, isPersonal = false }: ToolCardProps) {
  const Icon = getIcon(tool.iconName);
  
  // Special case for the Company Intelligence tool
  let href = tool.id === 'company-intelligence' ? '/company-intelligence' : `/tool/${tool.id}`;
  if (isPersonal) {
    href += '?personal=true';
  }

  return (
    <Link href={href} className="group block">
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
            {tool.creator && (
              <p className="text-xs text-muted-foreground mt-1">Created by: {tool.creator}</p>
            )}
          </div>
        </CardHeader>
        <CardContent className="flex-grow">
          <CardDescription>{tool.description}</CardDescription>
        </CardContent>
        <CardFooter className="flex-col items-start gap-4">
            <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-muted-foreground">Category:</span>
                <Badge variant="secondary">{tool.category.replace(/([A-Z])/g, ' $1').trim()}</Badge>
            </div>
             <div className="flex flex-col items-start gap-2 w-full">
                <span className="text-xs font-semibold text-muted-foreground">Operational Areas:</span>
                <div className="flex flex-wrap items-center gap-2">
                    <TooltipProvider>
                    {tool.operations_area.map(area => {
                        const OpIcon = getOperationIcon(area);
                        return (
                        <Tooltip key={area}>
                            <TooltipTrigger>
                                <Badge variant="outline" className="flex items-center gap-1.5 capitalize">
                                    <OpIcon className="h-3.5 w-3.5" />
                                </Badge>
                            </TooltipTrigger>
                            <TooltipContent>
                                <p className="capitalize">{area}</p>
                            </TooltipContent>
                        </Tooltip>
                        );
                    })}
                    </TooltipProvider>
                </div>
            </div>
        </CardFooter>
      </Card>
    </Link>
  );
}
