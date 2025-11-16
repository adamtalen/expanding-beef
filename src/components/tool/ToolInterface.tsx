'use client';

import { useState } from 'react';
import Link from 'next/link';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { Coins, Sparkles, Loader2, AlertTriangle } from 'lucide-react';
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
import { useUser, useFirestore, useDoc } from '@/firebase';
import { logTransaction } from '@/services/transactions';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';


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
  const Icon = getIcon(tool.iconName);

  // Render a specific component for the Sales Lead Qualifier tool
  if (tool.id === 'sales-lead-qualifier') {
    return <SalesLeadQualifierInterface tool={tool} />;
  }

  // Render a specific component for the PDF Extractor tool
  if (tool.id === 'extract-from-pdf') {
    return <ExtractFromPdfInterface tool={tool} />;
  }

  // Default UI for all other tools
  return <DefaultToolInterface tool={tool} Icon={Icon} />;
}


// The default single-textarea interface for most tools.
function DefaultToolInterface({ tool, Icon }: { tool: Tool, Icon: React.ElementType | null }) {
  const { user } = useUser();
  const firestore = useFirestore();
  const { data: userProfile } = useDoc<UserProfile>(user ? `users/${user.uid}` : null);
  const [loadingState, setLoadingState] = useState<LoadingState>('idle');
  const [output, setOutput] = useState<string>('');
  const { toast } = useToast();
  const stripePaymentLink = process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK;


  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      userInput: '',
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!firestore || !userProfile || !user) {
        toast({
            variant: "destructive",
            title: "Error",
            description: "User profile not loaded or database not available.",
        });
        return;
    }

    if ((userProfile.credits || 0) < tool.price) {
        toast({
            variant: "destructive",
            title: "Insufficient Credits",
            description: `You need ${tool.price} credits to use this tool, but you only have ${userProfile.credits || 0}.`,
        });
        return;
    }


    setLoadingState('validating');
    setOutput('');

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

      // Log transaction before executing
      const runId = await logTransaction(firestore, userProfile, tool, values, {});


      // Mock tool execution
      await new Promise((resolve) => setTimeout(resolve, 2000));

      // Mock output
      const mockOutput = `This is a mock response for "${tool.name}" based on your input:\n\n"${values.userInput}"\n\nRun ID: ${runId}\n...generation successful.`;
      setOutput(mockOutput);
      
      // Update transaction with output
      await logTransaction(firestore, userProfile, tool, values, { output: mockOutput });


      toast({
        title: 'Execution Successful',
        description: `${tool.price} credits have been deducted from your account.`,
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
  
  const hasSufficientCredits = userProfile ? (userProfile.credits || 0) >= tool.price : false;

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
            <div className="flex items-center gap-2 mt-4 text-lg font-semibold">
                <Coins className="h-5 w-5 text-amber-500" />
                <span>{tool.price} Credits per use</span>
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
                <Button type="submit" size="lg" disabled={loadingState !== 'idle' || !userProfile || !hasSufficientCredits}>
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
                {!hasSufficientCredits && userProfile && user && stripePaymentLink && (
                    <Alert variant="destructive" className="mt-4">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertTitle>Insufficient Credits</AlertTitle>
                        <AlertDescription>
                            You do not have enough credits to run this tool.
                            <Button asChild variant="link" className="p-0 h-auto ml-1">
                                <Link href={`${stripePaymentLink}?client_reference_id=${user.uid}`}>
                                    Purchase more credits.
                                </Link>
                            </Button>
                        </AlertDescription>
                    </Alert>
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
