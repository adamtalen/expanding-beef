
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Bot, Linkedin, Users, Library, BrainCircuit, BarChart3 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';

const features = [
  {
    icon: <Bot className="w-8 h-8 text-primary" />,
    title: 'AI-Powered Lead Qualification',
    description: 'AI analyzes a new lead, based on their needs, scores their potential, and routes high-value leads directly to your calendar for a meeting.',
    image: PlaceHolderImages.find(img => img.id === 'feature-1'),
  },
  {
    icon: <Linkedin className="w-8 h-8 text-primary" />,
    title: 'LinkedIn Social Media content strategy',
    description: 'Automated remixing and reformating of your media and content, into new content tailored for LinkedIn media posts, and scheduled delivery.',
    image: PlaceHolderImages.find(img => img.id === 'feature-2'),
  },
  {
    icon: <Users className="w-8 h-8 text-primary" />,
    title: 'Warm Talent outreach',
    description: "Delivery of AI created industry insights and industry news to talented individuals outside your company who'd make talented team members.",
    image: PlaceHolderImages.find(img => img.id === 'feature-3'),
  },
];

const pitchFeatures = [
  {
    icon: <Library className="w-8 h-8 text-primary" />,
    title: 'Centralize & Govern Your AI',
    description: 'Create a single source of truth. Eliminate shadow AI by providing a secure, curated marketplace of company-approved tools and controlling data access.',
  },
  {
    icon: <BrainCircuit className="w-8 h-8 text-primary" />,
    title: 'Unlock Company Intelligence',
    description: 'Enable your team to query internal knowledge bases securely. Get instant, context-aware answers from your own proprietary data, without public exposure.',
  },
  {
    icon: <BarChart3 className="w-8 h-8 text-primary" />,
    title: 'Drive Innovation & ROI',
    description: 'Rapidly deploy new AI automations by integrating APIs from the tools your team already uses, saving hundreds of man-hours. Then, observe AI usage, manage costs, and identify high-value use cases to measure the impact on productivity and performance.',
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
                Unleash your Potential with AI and automations
              </h1>
              <p className="text-lg md:text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
                The CompanyAI Portal is a central hub for discovering and integrating cutting-edge AI tools for your workflows.
              </p>
              <div className="flex justify-center gap-4">
                <Button asChild size="lg">
                  <Link href="/dashboard">
                    Explore Tools <ArrowRight className="ml-2 h-5 w-5" />
                  </Link>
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

        <section className="py-20 md:py-24 bg-card">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="font-headline text-3xl md:text-4xl font-bold text-foreground">
                A Marketplace for Innovation
              </h2>
              <p className="text-lg text-muted-foreground mt-2 max-w-2xl mx-auto">
                Access a curated selection of powerful AI tools for you and your Team.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {features.map((feature, index) => (
                <Card key={index} className="bg-background border-border/50 hover:border-primary/50 hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1">
                  <CardHeader className="flex flex-row items-center gap-4">
                    <div className="p-3 bg-primary/10 rounded-lg">
                      {feature.icon}
                    </div>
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
                Ready to automate the repetitive parts of your role?
              </h2>
              <p className="text-lg text-muted-foreground mt-4 mb-8">
                Sign up and empower yourself with the power of automations and artificial intelligence.
              </p>
              <Button asChild size="lg">
                <Link href="/signup">
                  Sign Up for Tool Access <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
            </div>
          </div>
        </section>

        <section className="py-20 md:py-24 bg-card">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="font-headline text-3xl md:text-4xl font-bold text-foreground">
                A Strategic Asset For Your Business
              </h2>
              <p className="text-lg text-muted-foreground mt-2 max-w-3xl mx-auto">
                The Company AI Portal is more than a collection of AI and automation tools to power your workflows—it's a secure, observable, and intelligent platform designed to transform how your organization leverages artificial intelligence.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {pitchFeatures.map((feature, index) => (
                <Card key={index} className="bg-background border-border/50">
                   <CardHeader className="flex flex-row items-center gap-4">
                    <div className="p-3 bg-primary/10 rounded-lg">
                      {feature.icon}
                    </div>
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

      </main>
      <Footer />
    </div>
  );
}
