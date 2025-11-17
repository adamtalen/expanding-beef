
'use client';

import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { Sparkles, Loader2, Coins, ShieldAlert } from 'lucide-react';
import { validateToolInputs } from '@/ai/flows/validate-tool-inputs';
import type { Tool, UserProfile } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '../ui/badge';
import { getIcon } from '@/lib/get-icon';
import { SalesLeadQualifierInterface } from './SalesLeadQualifierInterface';
import { ExtractFromPdfInterface } from './ExtractFromPdfInterface';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { logTransaction } from '@/services/transactions';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import { doc } from 'firebase/firestore';
import { Skeleton } from '../ui/skeleton';


interface ToolInterfaceProps {
  tool: Tool;
}

const formSchema = z.object({
  userInput: z.string().min(10, {
    message: 'Input must be at least 10 characters.',
  }),
});

type LoadingState = 'idle' | 'validating' | 'executing';

// This component acts as a router for different tool UIs.
export default function ToolInterface({ tool }: ToolInterfaceProps) {
  const { user } = useUser();
  const firestore = useFirestore();

  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);
  
  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userDocRef);

  if (isProfileLoading) {
    return (
        <div className="grid gap-8 md:grid-cols-3">
            <div className="md:col-span-1">
                <Skeleton className="h-72 w-full" />
            </div>
            <div className="md:col-span-2">
              <Skeleton className="h-96 w-full" />
            </div>
        </div>
    );
  }

  // Authorization Check
  if (userProfile && (!userProfile.operations_area || !userProfile.operations_area.includes(tool.operations_area))) {
    return (
        <Alert variant="destructive">
            <ShieldAlert className="h-4 w-4" />
            <AlertTitle>Access Denied</AlertTitle>
            <AlertDescription>
            You do not have the required permissions for the '{tool.operations_area}' operational area to use this tool.
            Please update your profile or contact an administrator.
            </AlertDescription>
        </Alert>
    );
  }

  // Render a specific component for the Sales Lead Qualifier tool
  if (tool.id === 'sales-lead-qualifier') {
    return <SalesLeadQualifierInterface tool={tool} />;
  }

  // Render a specific component for the PDF Extractor tool
  if (tool.id === 'extract-from-pdf') {
    return <ExtractFromPdfInterface tool={tool} />;
  }

  // Default UI for all other tools
  return <DefaultToolInterface tool={tool} />;
}


// The default single-textarea interface for most tools.
function DefaultToolInterface({ tool }: { tool: Tool }) {
  const { user } = useUser();
  const firestore = useFirestore();
  const Icon = getIcon(tool.iconName);

  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);

  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userDocRef);
  const [loadingState, setLoadingState] = useState<LoadingState>('idle');
  const [output, setOutput] = useState<string>('');
  const { toast } = useToast();


  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      userInput: '',
    },
  });

  const hasEnoughCoins = userProfile && (userProfile.coins || 0) >= tool.coin_cost;

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!firestore || !userProfile || !user) {
        toast({
            variant: "destructive",
            title: "Error",
            description: "User profile not loaded or database not available.",
        });
        return;
    }
    if (!hasEnoughCoins) {
        toast({
            variant: "destructive",
            title: "Insufficient Coins",
            description: "You do not have enough coins to use this tool.",
        });
        return;
    }


    setLoadingState('validating');
    setOutput('');

    let runId;
    try {
      const validation = await validateToolInputs({
        toolDescription: tool.apiDetails,
        userInput: values.userInput,
      });

      if (!validation.isValid) {
        toast({
          variant: 'destructive',
          title: 'Invalid Input',
          description: validation.reason,
        });
        setLoadingState('idle');
        return;
      }

      setLoadingState('executing');

      // Log transaction before executing and deduct coins
      runId = await logTransaction(firestore, userProfile, tool, values, {});


      // Mock tool execution
      await new Promise((resolve) => setTimeout(resolve, 2000));

      // Mock output
      const mockOutput = `This is a mock response for "${tool.name}" based on your input:\n\n"${values.userInput}"\n\nRun ID: ${runId}\n...generation successful.`;
      setOutput(mockOutput);
      
      // Update transaction with output
      if (runId) {
        await logTransaction(firestore, userProfile, tool, values, { output: mockOutput }, runId);
      }


      toast({
        title: 'Execution Successful',
        description: `${tool.coin_cost} coins have been deducted.`,
      });
    } catch (error: any) {
      console.error('An error occurred:', error);
      toast({
        variant: 'destructive',
        title: 'An Error Occurred',
        description: error.message || 'Something went wrong. Please try again.',
      });
      // If the error occurred after the transaction was logged, we should ideally refund the user.
      // For this internal tool, we will skip that complexity for now.
    } finally {
      setLoadingState('idle');
    }
  }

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
                <Badge variant="secondary" className="mt-1">{tool.category}</Badge>
              </div>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">{tool.longDescription}</p>
            <div className="mt-4 pt-4 border-t">
                 <div className="flex items-center justify-between text-lg font-semibold">
                    <span>Cost</span>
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
                {!hasEnoughCoins && !isProfileLoading && (
                    <Alert variant="destructive">
                        <Coins className="h-4 w-4" />
                        <AlertTitle>Insufficient Coins</AlertTitle>
                        <AlertDescription>
                            You do not have enough coins to use this tool. Please contact your administrator.
                        </AlertDescription>
                    </Alert>
                )}
                <FormField
                  control={form.control}
                  name="userInput"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-lg">Your Input</FormLabel>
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
                <Button type="submit" size="lg" disabled={loadingState !== 'idle' || isProfileLoading || !hasEnoughCoins}>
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
