
'use client';

import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { Sparkles, Loader2, Coins, ShieldAlert, Info } from 'lucide-react';
import { validateToolInputs } from '@/ai/flows/validate-tool-inputs';
import type { Tool, UserProfile } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '../ui/badge';
import { getIcon } from '@/lib/get-icon';
import { useUser, useFirestore } from '@/firebase';
import { logTransaction } from '@/services/transactions';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import { getOperationIcon } from '@/lib/get-operation-icon';
import { Tooltip, TooltipProvider, TooltipTrigger, TooltipContent } from '../ui/tooltip';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '../ui/select';

const formSchema = z.object({
  userInput: z.string().min(10, {
    message: 'Input must be at least 10 characters.',
  }),
  project: z.string().optional(),
});

type LoadingState = 'idle' | 'validating' | 'executing';

// This is the default interface for simple tools, now including project selection.
export function DefaultToolInterface({ tool, userProfile }: { tool: Tool, userProfile: UserProfile }) {
  const firestore = useFirestore();
  const Icon = getIcon(tool.iconName);
  const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

  const [loadingState, setLoadingState] = useState<LoadingState>('idle');
  const [output, setOutput] = useState<string>('');
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      userInput: '',
      project: '',
    },
  });

  // Example projects for the dropdown
  const projects = [
    'Unilever: Brussel BE Systems Deployment',
    'BMW: Scope of work build out',
    'Nestle: Lyon Fr, Marketing, authorizations system update'
  ];

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!firestore || !userProfile) {
        toast({
            variant: "destructive",
            title: "Error",
            description: "User profile not loaded or database not available.",
        });
        return;
    }

    setLoadingState('validating');
    setOutput('');

    let runId;
    try {
      // For this custom tool, we might skip AI validation or have a different kind
      // For now, we assume the input is valid.
      setLoadingState('executing');

      // Log transaction before executing and add coins
      runId = await logTransaction(firestore, userProfile, tool, values, {});

      // Mock tool execution
      await new Promise((resolve) => setTimeout(resolve, 2000));

      // Mock output based on project selection
      const mockOutput = `This is a mock response for the "${tool.name}" automation.\n\nProject: ${values.project}\nInput: "${values.userInput}"\n\nRun ID: ${runId}\n...generation successful.`;
      setOutput(mockOutput);
      
      // Update transaction with output
      if (runId) {
        await logTransaction(firestore, userProfile, tool, values, { output: mockOutput }, runId);
      }

      toast({
        title: 'Execution Successful',
        description: `You earned ${tool.coin_cost} coins!`,
      });
    } catch (error: any) {
      console.error('An error occurred:', error);
      toast({
        variant: 'destructive',
        title: 'An Error Occurred',
        description: error.message || 'Something went wrong. Please try again.',
      });
    } finally {
      setLoadingState('idle');
    }
  }

  // Determine if this specific tool should show the project dropdown
  const isWeeklyReportTool = tool.id.includes('weekly-project-report');

  return (
    <div className="grid gap-8 md:grid-cols-3">
      <div className="md:col-span-1">
        <Card className="sticky top-24">
          <CardHeader className="flex flex-row items-start gap-4">
              <div className="bg-primary/10 p-3 rounded-lg">
                {Icon ? <Icon className="h-8 w-8 text-primary" /> : null}
              </div>
              <div className="flex-1">
                <CardTitle className="text-2xl font-headline">{tool.name}</CardTitle>
                 <div className="flex flex-wrap items-center gap-2 mt-2">
                    <TooltipProvider>
                    {tool.operations_area.map(area => {
                        const OpIcon = getOperationIcon(area);
                        return (
                        <Tooltip key={area}>
                            <TooltipTrigger>
                                <Badge variant="outline" className="flex items-center gap-1.5 capitalize">
                                    <OpIcon className="h-3.5 w-3.5" />
                                    <span>{area}</span>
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
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">{tool.longDescription}</p>
            <div className="mt-4 pt-4 border-t">
                 <div className="flex items-center justify-between text-lg font-semibold">
                    <span>User Earns</span>
                    <div className="flex items-center gap-2">
                        <Coins className="h-5 w-5 text-amber-500" />
                        <span>{tool.coin_cost} Coins</span>
                    </div>
                 </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="md:col-span-2 space-y-8">
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Tool Interface</CardTitle>
            <CardDescription>Provide your input below to run the tool.</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                
                {isWeeklyReportTool && (
                  <FormField
                    control={form.control}
                    name="project"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Project</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a project..." />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {projects.map((project, index) => (
                                <SelectItem key={index} value={project}>{project}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}

                <FormField
                  control={form.control}
                  name="userInput"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-lg">Your Input / Notes</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder={tool.placeholder}
                          className="min-h-[150px] text-base"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 {isDemoMode ? (
                    <Alert>
                        <Info className="h-4 w-4" />
                        <AlertTitle>Demo Mode</AlertTitle>
                        <AlertDescription>Tool execution is disabled in demo mode.</AlertDescription>
                    </Alert>
                ) : (
                    <Button type="submit" size="lg" disabled={loadingState !== 'idle'}>
                        {loadingState === 'validating' && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {loadingState === 'validating' && 'Validating Input...'}
                        {loadingState === 'executing' && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {loadingState === 'executing' && 'Running Tool...'}
                        {loadingState === 'idle' && (
                            <>
                            <Sparkles className="mr-2 h-4 w-4" /> Run Tool
                            </>
                        )}
                    </Button>
                )}
              </form>
            </Form>
          </CardContent>
        </Card>

        {(loadingState !== 'idle' || output) && (
          <Card>
            <CardHeader>
              <CardTitle className="font-headline">Output</CardTitle>
            </CardHeader>
            <CardContent>
              {loadingState !== 'idle' && (
                <div className="flex items-center justify-center p-8 text-muted-foreground">
                    <Loader2 className="mr-3 h-6 w-6 animate-spin" />
                    <span>{loadingState === 'validating' ? 'Validating your input with AI...' : 'Executing tool, please wait...'}</span>
                </div>
              )}
              {output && (
                 <div className="p-4 bg-secondary/50 rounded-md">
                    <pre className="whitespace-pre-wrap font-sans text-sm text-foreground">{output}</pre>
                 </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
