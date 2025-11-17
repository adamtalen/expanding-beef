'use client';

import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import type { UserProfile } from '@/lib/types';
import { doc } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import SuperAdminView from './views/SuperAdminView';
import DataAdminView from './views/DataAdminView';
import DataManagerView from './views/DataManagerView';
import DataUserView from './views/DataUserView';
import AccessDeniedView from './views/AccessDeniedView';

export default function CompanyIntelligenceRouter() {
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
      <div>
        <Skeleton className="h-12 w-1/4 mb-4" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!userProfile) {
    return <AccessDeniedView reason="User profile not found." />;
  }

  switch (userProfile.access_level) {
    case 'super-admin':
      return <SuperAdminView userProfile={userProfile} />;
    case 'data-admin':
      return <DataAdminView userProfile={userProfile} />;
    case 'data-manager':
      return <DataManagerView userProfile={userProfile} />;
    case 'data-user':
      return <DataUserView userProfile={userProfile} />;
    default:
      return <AccessDeniedView reason="You do not have a valid access level to view this content." />;
  }
}
