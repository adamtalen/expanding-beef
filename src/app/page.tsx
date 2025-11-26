'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { useUser } from '@/firebase';
import { Logo } from '@/components/Logo';
import { Button } from '@/components/ui/button';
import { Loader2, Zap, BrainCircuit, ShieldCheck, LineChart, BarChart } from 'lucide-react';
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

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <Loader2 className="h-16 w-16 animate-spin text-primary" />
        <p className="ml-4 text-muted-foreground">Loading application...</p>
      </div>
    );
  }
  
  if (user) {
    // This state is temporary while the redirect is in progress.
    return (
        <div className="flex h-screen items-center justify-center bg-background">
            <Loader2 className="h-16 w-16 animate-spin text-primary" />
            <p className="ml-4 text-muted-foreground">Redirecting to dashboard...</p>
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
                        Unlock Your Team's Potential with CompanyAI
                    </h1>
                    <p className="text-lg md:text-xl text-muted-foreground max-w-3xl mx-auto mb-8 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
                        CompanyAI by Talent Associates is your in-house central marketplace and portal for discovering, building, and deploying powerful AI tools and automations that supercharge your teams workflow and productivity.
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
                        <p className="text-lg text-muted-foreground mt-2 max-w-3xl mx-auto">Make, use and manage your AI and automations, and incentivize your talented people for AI success.</p>
                    </div>
                    <div className="grid md:grid-cols-3 gap-8">
                        <div className="text-center p-8 border rounded-lg bg-card">
                            <div className="flex justify-center items-center h-16 w-16 rounded-full bg-primary/10 mx-auto mb-4">
                                <Zap className="h-8 w-8 text-primary" />
                            </div>
                            <h3 className="text-xl font-headline mb-2">Automate Workflows</h3>
                            <p className="text-muted-foreground">
                                Deploy custom AI automations to handle repetitive tasks across all operational areas of your business, freeing up your team for high-impact work.
                            </p>
                        </div>
                        <div className="text-center p-8 border rounded-lg bg-card">
                            <div className="flex justify-center items-center h-16 w-16 rounded-full bg-primary/10 mx-auto mb-4">
                                <BrainCircuit className="h-8 w-8 text-primary" />
                            </div>
                            <h3 className="text-xl font-headline mb-2">Share your Automation Success</h3>
                            <p className="text-muted-foreground">
                                A central platform allows a high performing AI workflow from one area of your business be discovered by another, compounding productivity gains across the organization.
                            </p>
                        </div>
                        <div className="text-center p-8 border rounded-lg bg-card">
                            <div className="flex justify-center items-center h-16 w-16 rounded-full bg-primary/10 mx-auto mb-4">
                                <Zap className="h-8 w-8 text-primary" />
                            </div>
                            <h3 className="text-xl font-headline mb-2">Built for Rapid Change</h3>
                            <p className="text-muted-foreground">
                                A centralized front end to custom AI tools allows you rapidly deploy new AI technologies from one location to maintain your competitive advantage- connect the back-end, configure and go.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

             {/* Strategic Asset Section */}
            <section className="py-16 md:py-24 bg-secondary/30">
                <div className="container mx-auto px-4">
                    <div className="text-center mb-12">
                        <h2 className="text-3xl md:text-4xl font-bold font-headline">A Strategic Asset For Your Business</h2>
                        <p className="text-lg text-muted-foreground mt-2 max-w-4xl mx-auto">
                            The Company AI Portal is more than a collection of AI and automation tools to power your workflows—it's a secure, observable, and intelligent platform designed to transform how your organization leverages artificial intelligence.
                        </p>
                    </div>
                    <div className="grid md:grid-cols-3 gap-8">
                        <div className="flex flex-col text-center p-8 border rounded-lg bg-card">
                            <div className="flex justify-center items-center h-16 w-16 rounded-full bg-primary/10 mx-auto mb-4">
                                <ShieldCheck className="h-8 w-8 text-primary" />
                            </div>
                            <h3 className="text-xl font-headline mb-2">Secure & Governed</h3>
                            <p className="text-muted-foreground">
                                Create a single source of truth. Eliminate shadow AI by providing a secure, curated marketplace of company-approved tools and controlling data access.
                            </p>
                        </div>
                        <div className="flex flex-col text-center p-8 border rounded-lg bg-card">
                             <div className="flex justify-center items-center h-16 w-16 rounded-full bg-primary/10 mx-auto mb-4">
                                <BrainCircuit className="h-8 w-8 text-primary" />
                            </div>
                            <h3 className="text-xl font-headline mb-2">Unlock Company Intelligence</h3>
                            <p className="text-muted-foreground">
                                Enable your team to query internal knowledge bases securely. Get instant, context-aware answers from your own proprietary data, without public exposure.
                            </p>
                        </div>
                        <div className="flex flex-col text-center p-8 border rounded-lg bg-card">
                             <div className="flex justify-center items-center h-16 w-16 rounded-full bg-primary/10 mx-auto mb-4">
                                <LineChart className="h-8 w-8 text-primary" />
                            </div>
                            <h3 className="text-xl font-headline mb-2">Drive Innovation & ROI</h3>
                            <p className="text-muted-foreground">
                                Rapidly deploy new AI automations, integrating the APIs from the tools your teams already use, saving hundreds of man-hours. Then, observe AI usage, manage costs, identify high-value use cases, and measure the impact on productivity and performance.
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
