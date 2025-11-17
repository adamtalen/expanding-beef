'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import type { UserProfile } from "@/lib/types";

interface DataManagerViewProps {
  userProfile: UserProfile;
}

export default function DataManagerView({ userProfile }: DataManagerViewProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Data Manager Dashboard</CardTitle>
        <CardDescription>Manage field settings within your operational areas.</CardDescription>
      </CardHeader>
      <CardContent>
        <p>Welcome, {userProfile.displayName}. As a Data Manager, you can change field settings for existing filestores.</p>
        <p className="mt-2 font-semibold">Your Areas: {userProfile.operations_area.join(', ')}</p>
        {/* Placeholder for Data Manager functionality */}
      </CardContent>
    </Card>
  );
}
