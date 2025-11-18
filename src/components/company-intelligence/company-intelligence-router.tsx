
'use client';

import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import type { UserProfile, AccessLevel } from '@/lib/types';
import { doc } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import SuperAdminView from './views/SuperAdminView';
import AccessDeniedView from './views/AccessDeniedView';
import ManageSchemasTab from './tabs/ManageSchemasTab';
import ManageMetadataTab from './tabs/ManageMetadataTab';
import QueryDatastoresTab from './tabs/QueryDatastoresTab';


const TABS_CONFIG = [
  {
    value: 'query',
    label: 'Query Datastores',
    component: QueryDatastoresTab,
    allowedRoles: ['super-admin', 'data-admin', 'data-manager', 'data-user'],
  },
  {
    value: 'manage-metadata',
    label: 'Manage Guardrails',
    component: ManageMetadataTab,
    allowedRoles: ['super-admin', 'data-admin', 'data-manager'],
  },
  {
    value: 'manage-schemas',
    label: 'Manage Schemas',
    component: ManageSchemasTab,
    allowedRoles: ['super-admin', 'data-admin'],
  },
  {
    value: 'filestore-management',
    label: 'Filestore Management',
    component: SuperAdminView,
    allowedRoles: ['super-admin'],
  },
];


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
        <Skeleton className="h-12 w-full mb-4" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!userProfile) {
    return <AccessDeniedView reason="User profile not found." />;
  }

  const accessibleTabs = TABS_CONFIG.filter(tab => 
    (tab.allowedRoles as AccessLevel[]).includes(userProfile.access_level)
  );

  if (accessibleTabs.length === 0) {
      return <AccessDeniedView reason="You do not have a valid access level to view this content." />;
  }

  return (
    <Tabs defaultValue={accessibleTabs[0].value} className="w-full">
      <TabsList className="grid w-full grid-cols-1 md:grid-cols-4">
        {accessibleTabs.map(tab => (
            <TabsTrigger key={tab.value} value={tab.value}>
                {tab.label}
            </TabsTrigger>
        ))}
      </TabsList>

      {accessibleTabs.map(tab => {
        const TabComponent = tab.component;
        return (
            <TabsContent key={tab.value} value={tab.value} className="mt-6">
                <TabComponent userProfile={userProfile} />
            </TabsContent>
        )
      })}
    </Tabs>
  );
}
