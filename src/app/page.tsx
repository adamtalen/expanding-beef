
'use client';

import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, BrainCircuit, LineChart, BarChartHorizontalBig, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { useUser } from '@/firebase';
import { Card, CardContent } from '@/components/ui/card';

const strategicFeatures = [
  {
    icon: BarChartHorizontalBig,
    name: 'Centralize & Govern Your AI',
    description: 'Create a single source of truth. Eliminate shadow AI by providing a secure, curated marketplace of company-approved tools and controlling data access.',
  },
  {
    icon: BrainCircuit,
    name: 'Unlock Company Intelligence',
    description: 'Enable your team to query internal knowledge bases securely. Get instant, context-aware answers from your own proprietary data, without public exposure.',
  },
  {
    icon: LineChart,
    name: 'Drive Innovation & ROI',
    description: 'Rapidly deploy new AI automations, integrating the APIs from the tools your teams already use, saving hundreds of man-hours. Then, observe AI usage, manage costs, identify high-value use cases, and measure the impact on productivity and performance.',
  },
];

export default function LandingPage() {
  const { user, isLoading } = useUser();
  const heroImage = PlaceHolderImages.find(img => img.id === 'hero-background');

  // NOTE: The redirect logic has been removed as requested.

  if (isLoading) {
    return (
        <div className="flex h-screen items-center justify-center">
            <Sparkles className="h-16 w-16 animate-spin text-primary" />
        </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Header />

      <main className="flex-grow">
        {/* Hero Section */}
        <section className="relative py-20 md:py-32">
          {heroImage && (
            <Image
                src={heroImage.imageUrl}
                alt={heroImage.description}
                fill
                className="object-cover"
                priority
                data-ai-hint={heroImage.imageHint}
            />
          )}
           <div className="absolute inset-0 bg-black/60 backdrop-blur-sm"></div>

          <div className="container mx-auto px-4 relative text-center text-white">
            <h1 className="text-4xl md:text-6xl font-bold font-headline mb-4 animate-fade-in-up">
              Unlock Your Team's Potential with AI
            </h1>
            <p className="text-lg md:text-xl text-primary-foreground/80 max-w-3xl mx-auto mb-8 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
              Welcome to CompanyAI, your central marketplace for discovering, exploring, and integrating powerful AI tools and automations into your daily workflow.
            </p>
            <div className="flex justify-center gap-4 animate-fade-in-up" style={{ animationDelay: '0.4s' }}>
              <Button asChild size="lg">
                <Link href={user ? "/dashboard" : "/login"}>
                  Get Started <ArrowRight className="ml-2" />
                </Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Strategic Asset Section */}
        <section className="py-20 bg-background">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12 max-w-4xl mx-auto">
              <h2 className="text-3xl md:text-4xl font-bold font-headline">A Strategic Asset For Your Business</h2>
              <p className="text-muted-foreground mt-4 text-lg">
                The Company AI Portal is more than a collection of AI and automation tools to power your
                workflows—it's a secure, observable, and intelligent platform designed to transform how
                your organization leverages artificial intelligence.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {strategicFeatures.map((feature) => (
                <Card key={feature.name} className="bg-card text-center p-6 shadow-lg border-transparent hover:border-primary/30 hover:shadow-xl transition-all duration-300">
                  <CardContent className="flex flex-col items-center gap-4 pt-6">
                    <div className="bg-primary/10 p-4 rounded-lg inline-block">
                        <feature.icon className="h-8 w-8 text-primary" />
                    </div>
                    <h3 className="text-xl font-semibold font-headline">{feature.name}</h3>
                    <p className="text-muted-foreground">{feature.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

      </main>

      <Footer />
    </div>
  );
}
