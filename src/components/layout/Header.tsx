'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogOut, PanelLeft, User, Database, LayoutDashboard, Coins, BrainCircuit, LineChart } from 'lucide-react';
import { signOut } from 'firebase/auth';
import { doc } from 'firebase/firestore';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Logo } from '../Logo';
import { useAuth, useUser, useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import { Skeleton } from '../ui/skeleton';
import type { UserProfile } from '@/lib/types';


const navLinks = [
  { href: '/dashboard', label: 'Marketplace' },
  { href: '/company-intelligence', label: 'Intelligence Hub', icon: BrainCircuit },
];

export default function Header() {
  const { user, isLoading: isUserLoading } = useUser();
  const firestore = useFirestore();
  const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';
  
  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);

  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userDocRef);

  const auth = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  
  const handleLogout = async () => {
    await signOut(auth);
    router.push('/');
  };
  
  const getInitials = (name: string | null | undefined) => {
    if (!name) return 'U';
    const names = name.split(' ');
    if (names.length > 1) {
      return names[0][0] + names[names.length - 1][0];
    }
    return name[0];
  };

  const isLoading = isUserLoading || isProfileLoading;
  const canAccessReporting = userProfile && ['data-manager', 'data-admin', 'super-admin'].includes(userProfile.access_level);
  
  // In demo mode, don't show the seed DB link
  const finalNavLinks = isDemoMode && !user ? navLinks.filter(link => link.href !== '/admin/seed-database') : navLinks;


  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center">
        <div className="mr-4 hidden md:flex">
          <Logo />
        </div>
        
        {/* Mobile Menu */}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="md:hidden">
              <PanelLeft className="h-6 w-6" />
              <span className="sr-only">Toggle Menu</span>
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="pr-0">
            <Link href="/" className="flex items-center" onClick={() => setOpen(false)}>
              <Logo />
            </Link>
            <nav className="mt-8 flex flex-col gap-4">
              {finalNavLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="text-lg font-medium text-foreground hover:text-primary"
                  onClick={() => setOpen(false)}
                >
                  {link.label}
                </Link>
              ))}
               {canAccessReporting && (
                 <Link
                    href="/reports"
                    className="text-lg font-medium text-foreground hover:text-primary"
                    onClick={() => setOpen(false)}
                    >
                    Reporting
                 </Link>
               )}
               {user && !isDemoMode && (
                 <Link
                    href="/admin/seed-database"
                    className="text-lg font-medium text-foreground hover:text-primary"
                    onClick={() => setOpen(false)}
                  >
                    Seed Database
                  </Link>
               )}
            </nav>
          </SheetContent>
        </Sheet>
        
        {/* Desktop Menu */}
        <nav className="hidden md:flex items-center gap-6 text-sm ml-6">
          {finalNavLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-foreground/60 transition-colors hover:text-foreground/80 flex items-center gap-2"
            >
              {link.icon ? <link.icon className="h-4 w-4" /> : null}
              {link.label}
            </Link>
          ))}
           {canAccessReporting && (
              <Link
                href="/reports"
                className="text-foreground/60 transition-colors hover:text-foreground/80 flex items-center gap-2"
              >
                <LineChart className="h-4 w-4" />
                Reporting
              </Link>
           )}
           {user && !isDemoMode && (
            <Link
              href="/admin/seed-database"
              className="text-foreground/60 transition-colors hover:text-foreground/80 flex items-center gap-1"
            >
              <Database className="h-4 w-4" /> Seed DB
            </Link>
           )}
        </nav>
        
        <div className="flex flex-1 items-center justify-end gap-4">
          {isLoading ? (
            <div className="flex items-center gap-4">
              <Skeleton className="h-8 w-8 rounded-full" />
            </div>
          ) : user && userProfile ? (
            <>
            <div className="hidden sm:flex items-center gap-2 bg-secondary text-secondary-foreground rounded-full px-3 py-1 text-sm font-medium">
                <Coins className="h-4 w-4 text-amber-500" />
                <span>{userProfile.coins?.toLocaleString() || 0}</span>
            </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={userProfile.photoURL || undefined} alt="User Avatar" />
                      <AvatarFallback>{getInitials(userProfile.displayName)}</AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end" forceMount>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">{userProfile.displayName || 'User'}</p>
                      <p className="text-xs leading-none text-muted-foreground">
                        {userProfile.email}
                      </p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/profile">
                        <User className="mr-2 h-4 w-4" />
                        <span>Profile</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard">
                        <LayoutDashboard className="mr-2 h-4 w-4" />
                        <span>Dashboard</span>
                    </Link>
                  </DropdownMenuItem>
                  {canAccessReporting && (
                    <DropdownMenuItem asChild>
                        <Link href="/reports">
                            <LineChart className="mr-2 h-4 w-4" />
                            <span>Reporting</span>
                        </Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout}>
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Log out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Button variant="ghost" asChild>
                <Link href="/login">Log In</Link>
              </Button>
               {!isDemoMode && (
                  <Button asChild>
                    <Link href="/signup">Sign Up</Link>
                  </Button>
               )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
