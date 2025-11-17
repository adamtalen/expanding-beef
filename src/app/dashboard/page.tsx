import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import DashboardClient from "@/components/dashboard/DashboardClient";
import { Coins, Sparkles, Rocket } from "lucide-react";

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
            <div className="text-sm text-muted-foreground space-y-2 pt-2">
              <p className="flex items-center gap-2"><Coins className="h-4 w-4 text-amber-500" /> Users earn coins by using AI and automations - to incentivize you for using automations. We want you to automate as much as possible and engage in more important, high value tasks, in need of your talents.</p>
              <p className="flex items-center gap-2"><Rocket className="h-4 w-4 text-primary" /> In the future, you'll be able to make AI Automations and add them to the marketplace, and earn coins when others run your automations too!</p>
            </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-5 gap-8">
            <DashboardClient />
        </div>
      </main>
      <Footer />
    </div>
  );
}
