import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import DashboardClient from "@/components/dashboard/DashboardClient";

export default function DashboardPage() {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-grow container mx-auto px-4 py-8 md:py-12">
        <div className="space-y-4 mb-8">
            <h1 className="text-3xl md:text-4xl font-bold font-headline text-foreground">
                AI Tool Marketplace
            </h1>
            <p className="text-muted-foreground text-lg">
                Discover, explore, and integrate powerful AI tools into your workflow.
            </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-5 gap-8">
            <DashboardClient />
        </div>
      </main>
      <Footer />
    </div>
  );
}
