
'use client';

import { useState } from 'react';
import type { Tool, UserProfile } from '@/lib/types';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { logTransaction } from '@/services/transactions';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import { doc } from 'firebase/firestore';
import { Skeleton } from '../ui/skeleton';
import { ShieldAlert } from 'lucide-react';
import { SalesLeadQualifierInterface } from './SalesLeadQualifierInterface';
import { ExtractFromPdfInterface } from './ExtractFromPdfInterface';
import { GenericWebhookInterface } from './GenericWebhookInterface';
import { ChatWithGptInterface } from './ChatWithGptInterface';
import { LeadQualificationRequestInterface } from './LeadQualificationRequestInterface';
import { SocialMediaRequestInterface } from './SocialMediaRequestInterface';
import { TalentOutreachRequestInterface } from './TalentOutreachRequestInterface';
import { GeneralAutomationRequestInterface } from './GeneralAutomationRequestInterface';
import { SubmitWorkflowInterface } from './SubmitWorkflowInterface';
import { DefaultToolInterface } from './DefaultToolInterface';

interface ToolInterfaceProps {
  tool: Tool;
  isPersonal?: boolean;
}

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
  
  // Personal tools bypass the operational area check if they are being viewed by their owner
  const isOwner = isPersonal && userProfile.uid === (tool as any).ownerId;

  if (!isOwner && !isPersonal && !hasAccess(userProfile.operations_area, tool.operations_area)) {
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
