'use client';

import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { ShieldAlert } from 'lucide-react';

interface AccessDeniedViewProps {
    reason: string;
}

export default function AccessDeniedView({ reason }: AccessDeniedViewProps) {
  return (
    <Alert variant="destructive">
      <ShieldAlert className="h-4 w-4" />
      <AlertTitle>Access Denied</AlertTitle>
      <AlertDescription>
        {reason} Please contact an administrator if you believe this is an error.
      </AlertDescription>
    </Alert>
  );
}
