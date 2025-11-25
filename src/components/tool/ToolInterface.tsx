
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
import { GenericWebhookInterface } from './GenericWebhookInterface';
import { ChatWithGptInterface } from './ChatWithGptInterface';
import { LeadQualificationRequestInterface } from './LeadQualificationRequestInterface';
import { SocialMediaRequestInterface } from './SocialMediaRequestInterface';
import { TalentOutreachRequestInterface } from './TalentOutreachRequestInterface';
import { GeneralAutomationRequestInterface } from './GeneralAutomationRequestInterface';
import { SubmitWorkflowInterface } from './SubmitWorkflowInterface';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { logTransaction } from '@/services/transactions';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import { doc } from 'firebase/firestore';
import { Skeleton } from '../ui/skeleton';
import { getOperationIcon } from '@/lib/get-operation-icon';
import { Tooltip, TooltipProvider, TooltipTrigger, TooltipContent } from '../ui/tooltip';

interface ToolInterfaceProps {
  tool: Tool;
  isPersonal?: boolean;
}

const formSchema = z.object({
  userInput: z.string().min(10, {
    message: 'Input must be at least 10 characters.',
  }),
});

type LoadingState = 'idle' | 'validating' | 'executing';

// Helper function to check for access
const hasAccess = (userAreas: string[], toolAreas: string[]): boolean => {
  if (!userAreas || !toolAreas) return false;
  return userAreas.some(area => toolAreas.includes(area));
};

// This component acts as a router for different tool UIs.
export default function ToolInterface({ tool, isPersonal }: ToolInterfaceProps) {
  const { user, isLoading: isUserLoading } = useUser();
  const firestore = useFirestore();

  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);
  
  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userDocRef);

  const isLoading = isUserLoading || isProfileLoading;

  if (isLoading) {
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

  if (!userProfile) {
      return (
        <Alert variant="destructive">
            <ShieldAlert className="h-4 w-4" />
            <AlertTitle>User Not Found</AlertTitle>
            <AlertDescription>
                We couldn't load your user profile. Please try logging in again.
            </AlertDescription>
        </Alert>
      );
  }
  
  // Personal tools bypass the operational area check
  if (!isPersonal && !hasAccess(userProfile.operations_area, tool.operations_area)) {
    return (
        <Alert variant="destructive">
            <ShieldAlert className="h-4 w-4" />
            <AlertTitle>Access Denied</AlertTitle>
            <AlertDescription>
              You do not have the required permissions for the operational areas served by this tool.
              Please update your profile or contact an administrator.
            </AlertDescription>
        </Alert>
    );
  }

  // If authorization passes, render the correct tool interface.
  if (tool.id === 'sales-lead-qualifier') {
    return <SalesLeadQualifierInterface tool={tool} userProfile={userProfile} />;
  }
  if (tool.id === 'extract-from-pdf') {
    return <ExtractFromPdfInterface tool={tool} userProfile={userProfile} />;
  }
  if (tool.id === 'generic-webhook-tool') {
    return <GenericWebhookInterface tool={tool} userProfile={userProfile} />;
  }
  if (tool.id === 'chat-with-chatgpt') {
    return <ChatWithGptInterface tool={tool} userProfile={userProfile} />;
  }
  if (tool.id === 'request-lead-qualification-build') {
    return <LeadQualificationRequestInterface tool={tool} userProfile={userProfile} />;
  }
  if (tool.id === 'request-social-media-strategy-build') {
    return <SocialMediaRequestInterface tool={tool} userProfile={userProfile} />;
  }
  if (tool.id === 'request-warm-talent-outreach-build') {
    return <TalentOutreachRequestInterface tool={tool} userProfile={userProfile} />;
  }
  if (tool.id === 'general-request-ai-automation') {
    return <GeneralAutomationRequestInterface tool={tool} userProfile={userProfile} />;
  }
  if (tool.id === 'submit-workflow-tool') {
    return <SubmitWorkflowInterface tool={tool} userProfile={userProfile} />;
  }


  return <DefaultToolInterface tool={tool} userProfile={userProfile} />;
}


// The default single-textarea interface for most tools.
function DefaultToolInterface({ tool, userProfile }: { tool: Tool, userProfile: UserProfile }) {
  const firestore = useFirestore();
  const Icon = getIcon(tool.iconName);

  const [loadingState, setLoadingState] = useState<LoadingState>('idle');
  const [output, setOutput] = useState<string>('');
  const { toast } = useToast();


  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      userInput: '',
    },
  });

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

      // Log transaction before executing and add coins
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
        description: `You earned ${tool.coin_cost} coins!`,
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
