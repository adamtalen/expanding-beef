
'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import type { UserProfile } from "@/lib/types";

interface TabProps {
  userProfile: UserProfile;
}

export default function QueryDatastoresTab({ userProfile }: TabProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Query Datastores</CardTitle>
        <CardDescription>
            Use the intelligence agent to chat with your data. (Coming Soon)
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p>This will be the main chat interface for all authorized users to query the knowledge graph.</p>
        <p className="mt-2 font-semibold">Your Access Level: <span className="capitalize">{userProfile.access_level}</span></p>
      </CardContent>
    </Card>
  );
}
