'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import type { UserProfile } from "@/lib/types";

interface DataUserViewProps {
  userProfile: UserProfile;
}

export default function DataUserView({ userProfile }: DataUserViewProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Intelligence Chat</CardTitle>
        <CardDescription>Query filestores from your operational areas.</CardDescription>
      </CardHeader>
      <CardContent>
        <p>Welcome, {userProfile.displayName}. As a Data User, you can chat with the intelligence agent to query data from your filestores.</p>
        <p className="mt-2 font-semibold">Your Areas: {userProfile.operations_area.join(', ')}</p>
        {/* Placeholder for Chatbot interface */}
      </CardContent>
    </Card>
  );
}
