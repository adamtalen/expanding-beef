import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Bot, ScanEye, Code, FileText } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';

const features = [
  {
    icon: <Bot className="w-8 h-8 text-primary" />,
    title: 'Advanced Text Generation',
    description: 'Leverage state-of-the-art models to generate creative and contextually relevant text for any application.',
    image: PlaceHolderImages.find(img => img.id === 'feature-1'),
  },
  {
    icon: <ScanEye className="w-8 h-8 text-primary" />,
    title: 'Intelligent Image Analysis',
    description: 'Extract valuable insights from images, from object detection to sentiment analysis, with powerful vision APIs.',
    image: PlaceHolderImages.find(img => img.id === 'feature-2'),
  },
  {
    icon: <Code className="w-8 h-8 text-primary" />,
    title: 'Efficient Code Helpers',
    description: 'Boost your development workflow with AI-powered code completion, debugging, and optimization tools.',
    image: PlaceHolderImages.find(img => img.id === 'feature-3'),
  },
];

export default function Home() {
  const heroImage = PlaceHolderImages.find(img => img.id === 'hero-background');

  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-grow">
        <section className="relative py-20 md:py-32 bg-background">
          <div className="container mx-auto px-4 text-center">
            <div className="max-w-4xl mx-auto">
              <h1 className="font-headline text-4xl md:text-6xl font-bold tracking-tight mb-4 text-foreground animate-fade-in-up">
                Unleash the Power of AI
              </h1>
              <p className="text-lg md:text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
                AI ToolForge is your central hub for discovering, purchasing, and integrating cutting-edge AI tools into your workflow.
              </p>
              <div className="flex justify-center gap-4">
                <Button asChild size="lg">
                  <Link href="/dashboard">
                    Get Started <ArrowRight className="ml-2 h-5 w-5" />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link href="/pricing">View Pricing</Link>
                </Button>
              </div>
            </div>
          </div>
          {heroImage && (
            <div className="absolute inset-0 -z-10 overflow-hidden">
                <Image
                  src={heroImage.imageUrl}
                  alt={heroImage.description}
                  fill
                  className="object-cover opacity-5"
                  data-ai-hint={heroImage.imageHint}
                />
              <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-transparent"></div>
            </div>
          )}
        </section>

        <section className="py-20 md:py-24 bg-secondary/50">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="font-headline text-3xl md:text-4xl font-bold text-foreground">
                A Marketplace for Innovation
              </h2>
              <p className="text-lg text-muted-foreground mt-2 max-w-2xl mx-auto">
                Access a curated selection of powerful AI tools through a simple credit-based system.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {features.map((feature, index) => (
                <Card key={index} className="bg-card/50 backdrop-blur-sm border-border/50 hover:border-primary/50 hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1">
                  <CardHeader className="flex flex-row items-center gap-4">
                    {feature.icon}
                    <CardTitle className="font-headline text-xl">{feature.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground">{feature.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="py-20 md:py-24 bg-background">
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto text-center">
              <h2 className="font-headline text-3xl md:text-4xl font-bold text-foreground">
                Ready to Forge the Future?
              </h2>
              <p className="text-lg text-muted-foreground mt-4 mb-8">
                Join AI ToolForge today and revolutionize your projects with the power of artificial intelligence.
              </p>
              <Button asChild size="lg">
                <Link href="/signup">
                  Sign Up for Free <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
