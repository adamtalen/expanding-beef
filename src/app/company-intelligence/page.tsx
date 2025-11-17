'use client';

import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import CompanyIntelligenceRouter from "@/components/company-intelligence/CompanyIntelligenceRouter";

export default function CompanyIntelligencePage() {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-grow container mx-auto px-4 py-8 md:py-12">
        <div className="space-y-4 mb-8">
          <h1 className="text-3xl md:text-4xl font-bold font-headline text-foreground">
            Company Intelligence Hub
          </h1>
          <p className="text-muted-foreground text-lg">
            Manage data, configure filestores, and chat with your company's knowledge graph.
          </p>
        </div>
        <CompanyIntelligenceRouter />
      </main>
      <Footer />
    </div>
  );
}
