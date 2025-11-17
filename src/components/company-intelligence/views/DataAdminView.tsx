'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import type { UserProfile } from "@/lib/types";

interface DataAdminViewProps {
  userProfile: UserProfile;
}

export default function DataAdminView({ userProfile }: DataAdminViewProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Data Admin Dashboard</CardTitle>
        <CardDescription>Manage filestore parameters for your operational areas.</CardDescription>
      </CardHeader>
      <CardContent>
        <p>Welcome, {userProfile.displayName}. As a Data Admin, you can set parameters for filestore upload fields to define metadata for the knowledge graph.</p>
        <p className="mt-2 font-semibold">Your Areas: {userProfile.operations_area.join(', ')}</p>
        {/* Placeholder for Data Admin functionality */}
      </CardContent>
    </Card>
  );
}
