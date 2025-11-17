
'use client';

import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { Coins, Sparkles, Loader2 } from 'lucide-react';
import type { Tool, UserProfile } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '../ui/badge';
import { getIcon } from '@/lib/get-icon';
import { qualifyLead } from '@/ai/flows/qualify-lead-flow';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import { AlertTriangle } from 'lucide-react';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { logTransaction } from '@/services/transactions';
import { doc } from 'firebase/firestore';


interface ToolInterfaceProps {
  tool: Tool;
}

const formSchema = z.object({
  linkedinUrl: z.string().url({ message: 'Please enter a valid LinkedIn URL.' }),
  criteria: z.string().min(10, {
    message: 'Qualification criteria must be at least 10 characters.',
  }),
});

type LoadingState = 'idle' | 'executing';

export function SalesLeadQualifierInterface({ tool }: ToolInterfaceProps) {
  const { user } = useUser();
  const firestore = useFirestore();

  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);

  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userDocRef);
  const [loadingState, setLoadingState] = useState<LoadingState>('idle');
  const [output, setOutput] = useState<string>('');
  const { toast } = useToast();
  const Icon = getIcon(tool.iconName);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      linkedinUrl: '',
      criteria: '',
    },
  });
  
  const hasEnoughCoins = userProfile && (userProfile.coins || 0) >= tool.coin_cost;

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!tool.webhookUrl || !firestore || !userProfile || !user) {
      toast({
        variant: 'destructive',
        title: 'Configuration Error',
        description: 'The tool is not configured correctly or user data is missing.',
      });
      return;
    }
    if (!hasEnoughCoins) {
      toast({
        variant: "destructive",
        title: "Insufficient Coins",
        description: "You don't have enough coins to use this tool.",
      });
      return;
    }

    setLoadingState('executing');
    setOutput('');

    let runId;
    try {
      const timestamp = new Date().toISOString();
      runId = await logTransaction(firestore, userProfile, tool, values, {});
      
      const result = await qualifyLead({
        ...values,
        webhookUrl: tool.webhookUrl,
        runId,
        toolName: tool.name,
        timestamp,
      });

      setOutput(result);
      if (runId) {
        await logTransaction(firestore, userProfile, tool, values, result, runId);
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
        description: error.message || 'Something went wrong. Please check the console for details.',
      });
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
        {!tool.webhookUrl ? (
           <Alert variant="destructive">
             <AlertTriangle className="h-4 w-4" />
             <AlertTitle>Configuration Error</AlertTitle>
             <AlertDescription>
               This tool is missing its Connected URL. Please contact support or an administrator.
             </AlertDescription>
           </Alert>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle className="font-headline">Tool Interface</CardTitle>
              <CardDescription>Provide the lead details below to run the qualification.</CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                 {!hasEnoughCoins && !isProfileLoading && (
                    <Alert variant="destructive">
                        <Coins className="h-4 w-4" />
                        <AlertTitle>Insufficient Coins</AlertTitle>
                        <AlertDescription>
                            You do not have enough coins to use this tool.
                        </AlertDescription>
                    </Alert>
                  )}
                  <FormField
                    control={form.control}
                    name="linkedinUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>LinkedIn Profile URL</FormLabel>
                        <FormControl>
                          <Input placeholder="https://www.linkedin.com/in/username" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="criteria"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Qualification Criteria</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder={tool.placeholder}
                            className="min-h-[100px]"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button type="submit" size="lg" disabled={loadingState !== 'idle' || isProfileLoading || !hasEnoughCoins}>
                    {loadingState === 'executing' ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Qualifying Lead...
                      </>
                    ) : (
                      <>
                        <Sparkles className="mr-2 h-4 w-4" /> Run Qualifier
                      </>
                    )}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        )}


        {(loadingState === 'executing' || output) && (
          <Card>
            <CardHeader>
              <CardTitle className="font-headline">Qualification Result</CardTitle>
            </CardHeader>
            <CardContent>
              {loadingState === 'executing' && (
                <div className="flex items-center justify-center p-8 text-muted-foreground">
                  <Loader2 className="mr-3 h-6 w-6 animate-spin" />
                  <span>Contacting AIServices, please wait...</span>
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
