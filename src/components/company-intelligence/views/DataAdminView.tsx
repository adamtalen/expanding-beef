
'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import type { UserProfile } from "@/lib/types";

// This view is now effectively handled by the "Set Metadata" tab.
// A user with data-admin rights will see that tab.
// We are keeping this file for potential future use if a dedicated
// Data Admin dashboard page is needed, but for now it just provides a message.

interface DataAdminViewProps {
  userProfile: UserProfile;
}

export default function DataAdminView({ userProfile }: DataAdminViewProps) {
  return (
    <Card>
        <CardHeader>
            <CardTitle>Data Admin Instructions</CardTitle>
            <CardDescription>
                Your role allows you to manage filestore schemas.
            </CardDescription>
        </CardHeader>
        <CardContent>
             <p>
                Please use the <strong>'Set Metadata Types'</strong> tab to define schemas and guardrails for filestores in your operational areas.
            </p>
            <p className="mt-2 font-semibold">
                Your areas: <span className="font-semibold capitalize">{userProfile.operations_area.join(', ')}</span>
            </p>
        </CardContent>
    </Card>
  );
}
