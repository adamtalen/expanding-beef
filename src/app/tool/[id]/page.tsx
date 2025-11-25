
'use client';
import { notFound, useParams, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import ToolInterface from '@/components/tool/ToolInterface';
import { useDoc, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import type { Tool } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { doc } from 'firebase/firestore';

export default function ToolPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const firestore = useFirestore();
  const { user } = useUser();
  
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const isPersonal = searchParams.get('personal') === 'true';

  const toolDocRef = useMemoFirebase(() => {
      if (!firestore || !id) return null;
      if (isPersonal) {
          if (!user) return null; // Wait for user to be available for personal tools
          return doc(firestore, `users/${user.uid}/personal_tools`, id);
      }
      return doc(firestore, 'tools', id);
  }, [firestore, id, isPersonal, user]);

  const { data: tool, isLoading } = useDoc<Tool>(toolDocRef);

  if (isLoading) {
    return (
        <div className="flex flex-col min-h-screen">
        <Header />
        <main className="flex-grow container mx-auto px-4 py-8 md:py-12">
          <div className="mb-6">
            <Skeleton className="h-6 w-48" />
          </div>
          <div className="grid gap-8 md:grid-cols-3">
              <div className="md:col-span-1">
                  <Skeleton className="h-72 w-full" />
              </div>
              <div className="md:col-span-2">
                <Skeleton className="h-96 w-full" />
              </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!tool) {
    notFound();
  }

  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-grow container mx-auto px-4 py-8 md:py-12">
        <div className="mb-6">
          <Link
            href="/dashboard"
            className="flex items-center text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ChevronLeft className="h-4 w-4 mr-1" />
            Back to Marketplace
          </Link>
        </div>
        <ToolInterface tool={tool} isPersonal={isPersonal} />
      </main>
      <Footer />
    </div>
  );
}
