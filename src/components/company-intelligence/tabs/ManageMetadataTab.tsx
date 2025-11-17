
'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import type { UserProfile } from "@/lib/types";

interface TabProps {
  userProfile: UserProfile;
}

export default function ManageMetadataTab({ userProfile }: TabProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Manage Metadata</CardTitle>
        <CardDescription>
            Adjust settings for specific fields within filestores you have access to. (Coming Soon)
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p>This is where Data Managers will fine-tune field settings.</p>
        <p className="mt-2 font-semibold">Your Access Level: <span className="capitalize">{userProfile.access_level}</span></p>
      </CardContent>
    </Card>
  );
}
