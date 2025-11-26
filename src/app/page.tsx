
'use client';

import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Bot, Code, ScanEye, Sparkles, FileText, BrainCircuit } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { useUser } from '@/firebase';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

const features = [
  {
    icon: BrainCircuit,
    name: 'Company Intelligence',
    description: 'Get answers from an AI agent that understands your business and your data.',
    image: PlaceHolderImages.find(img => img.id === 'feature-1'),
  },
  {
    icon: FileText,
    name: 'Content Generation',
    description: 'Create high-quality articles, marketing copy, and more in seconds.',
    image: PlaceHolderImages.find(img => img.id === 'tool-text-generation'),
  },
  {
    icon: ScanEye,
    name: 'Image Analysis',
    description: 'Unlock powerful insights from images with object, face, and text detection.',
    image: PlaceHolderImages.find(img => img.id === 'tool-image-analysis'),
  },
  {
    icon: Code,
    name: 'Code Assistant',
    description: 'Supercharge your development workflow with AI-powered code suggestions.',
    image: PlaceHolderImages.find(img => img.id === 'tool-code-helper'),
  },
];

export default function LandingPage() {
    const { user, isLoading } = useUser();
    const router = useRouter();

    useEffect(() => {
        if (!isLoading && user) {
            router.push('/dashboard');
        }
    }, [user, isLoading, router]);

  const heroImage = PlaceHolderImages.find(img => img.id === 'hero-background');

  if (isLoading) {
    return (
        <div className="flex h-screen items-center justify-center">
            <Sparkles className="h-16 w-16 animate-spin text-primary" />
        </div>
    );
  }
  
  if(user) {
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
                <Link href="/login">
                  Get Started <ArrowRight className="ml-2" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="bg-transparent text-white border-white hover:bg-white hover:text-black">
                <Link href="/dashboard">View Demo</Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-20 bg-secondary/30">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-bold font-headline">A Universe of AI at Your Fingertips</h2>
              <p className="text-muted-foreground mt-2 max-w-2xl mx-auto">
                From generating content to analyzing complex data, find the perfect tool to streamline your work and drive innovation.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {features.map((feature, index) => (
                <div key={index} className="bg-card p-6 rounded-lg shadow-sm text-center transform transition-transform duration-300 hover:-translate-y-2">
                    <div className="inline-block p-4 bg-primary/10 rounded-full mb-4">
                        <feature.icon className="h-8 w-8 text-primary" />
                    </div>
                    <h3 className="text-xl font-semibold font-headline mb-2">{feature.name}</h3>
                    <p className="text-muted-foreground">{feature.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-20">
          <div className="container mx-auto px-4 text-center">
            <h2 className="text-3xl md:text-4xl font-bold font-headline">Ready to Get Started?</h2>
            <p className="text-muted-foreground mt-2 mb-6 max-w-2xl mx-auto">
              Log in to access the full marketplace, or explore our interactive demo to see what's possible.
            </p>
            <Button asChild size="lg">
              <Link href="/login">Access the Marketplace</Link>
            </Button>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
