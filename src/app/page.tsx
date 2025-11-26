
'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { useUser } from '@/firebase';
import { Logo } from '@/components/Logo';
import { Button } from '@/components/ui/button';
import { Loader2, Zap, BrainCircuit, ShieldCheck } from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { PlaceHolderImages } from '@/lib/placeholder-images';

const heroImage = PlaceHolderImages.find(p => p.id === 'hero-background');

export default function LandingPage() {
  const { user, isLoading } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && user) {
      router.push('/dashboard');
    }
  }, [user, isLoading, router]);

  if (isLoading || user) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <Loader2 className="h-16 w-16 animate-spin text-primary" />
        <p className="ml-4 text-muted-foreground">Loading application...</p>
      </div>
    );
  }
  
  return (
    <div className="flex flex-col min-h-screen bg-background">
        <Header />
        <main className="flex-grow">
            {/* Hero Section */}
            <section className="relative py-20 md:py-32 bg-secondary/30">
                {heroImage && (
                    <Image
                        src={heroImage.imageUrl}
                        alt={heroImage.description}
                        fill
                        className="object-cover z-0 opacity-10"
                        priority
                        data-ai-hint={heroImage.imageHint}
                    />
                )}
                <div className="container mx-auto px-4 relative z-10 text-center">
                    <h1 className="text-4xl md:text-6xl font-bold font-headline mb-4 animate-fade-in-up">
                        Unlock Your Team's Potential with AI
                    </h1>
                    <p className="text-lg md:text-xl text-muted-foreground max-w-3xl mx-auto mb-8 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
                        CompanyAI is the central marketplace for discovering, building, and deploying powerful AI tools and automations that supercharge your workflow.
                    </p>
                    <div className="flex justify-center gap-4 animate-fade-in-up" style={{ animationDelay: '0.4s' }}>
                        <Button asChild size="lg">
                            <Link href="/login">Get Started</Link>
                        </Button>
                        <Button asChild size="lg" variant="outline">
                            <Link href="/signup">Sign Up</Link>
                        </Button>
                    </div>
                </div>
            </section>

            {/* Features Section */}
            <section className="py-16 md:py-24">
                <div className="container mx-auto px-4">
                    <div className="text-center mb-12">
                        <h2 className="text-3xl md:text-4xl font-bold font-headline">Why CompanyAI?</h2>
                        <p className="text-lg text-muted-foreground mt-2">A unified platform for enterprise-grade AI solutions.</p>
                    </div>
                    <div className="grid md:grid-cols-3 gap-8">
                        <div className="text-center p-8 border rounded-lg bg-card">
                            <div className="flex justify-center items-center h-16 w-16 rounded-full bg-primary/10 mx-auto mb-4">
                                <Zap className="h-8 w-8 text-primary" />
                            </div>
                            <h3 className="text-xl font-headline mb-2">Automate Workflows</h3>
                            <p className="text-muted-foreground">
                                Build and deploy custom AI automations to handle repetitive tasks, from lead qualification to content generation, freeing up your team for high-impact work.
                            </p>
                        </div>
                        <div className="text-center p-8 border rounded-lg bg-card">
                            <div className="flex justify-center items-center h-16 w-16 rounded-full bg-primary/10 mx-auto mb-4">
                                <BrainCircuit className="h-8 w-8 text-primary" />
                            </div>
                            <h3 className="text-xl font-headline mb-2">Centralized Intelligence</h3>
                            <p className="text-muted-foreground">
                                Connect to your company's knowledge bases. Our Company Intelligence Hub allows you to query your internal data securely to get actionable insights.
                            </p>
                        </div>
                        <div className="text-center p-8 border rounded-lg bg-card">
                            <div className="flex justify-center items-center h-16 w-16 rounded-full bg-primary/10 mx-auto mb-4">
                                <ShieldCheck className="h-8 w-8 text-primary" />
                            </div>
                            <h3 className="text-xl font-headline mb-2">Secure & Governed</h3>
                            <p className="text-muted-foreground">
                                Maintain control with role-based access, observability, and robust guardrails. Ensure all AI usage aligns with company policy and security standards.
                            </p>
                        </div>
                    </div>
                </div>
            </section>
        </main>
        <Footer />
    </div>
  );
}
