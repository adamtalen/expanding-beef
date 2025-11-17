
'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import type { UserProfile } from "@/lib/types";

interface TabProps {
  userProfile: UserProfile;
}

export default function SetMetadataTab({ userProfile }: TabProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Set Metadata Types</CardTitle>
        <CardDescription>
            Define and manage the metadata schemas for different operational areas. (Coming Soon)
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p>This is where Data Admins and Super Admins will configure the required fields and guardrails for filestore uploads.</p>
        <p className="mt-2 font-semibold">Your Access Level: <span className="capitalize">{userProfile.access_level}</span></p>
      </CardContent>
    </Card>
  );
}
