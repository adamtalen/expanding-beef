'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import type { UserProfile } from "@/lib/types";

interface SuperAdminViewProps {
  userProfile: UserProfile;
}

export default function SuperAdminView({ userProfile }: SuperAdminViewProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Super Admin Dashboard</CardTitle>
        <CardDescription>Full control over all Company Intelligence filestores.</CardDescription>
      </CardHeader>
      <CardContent>
        <p>Welcome, {userProfile.displayName}. As a Super Admin, you can create, edit, and delete filestores for any operational area.</p>
        {/* Placeholder for Super Admin functionality */}
      </CardContent>
    </Card>
  );
}
