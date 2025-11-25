
'use client';

import { useState, useMemo } from 'react';
import { Input } from '@/components/ui/input';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { collection } from 'firebase/firestore';
import type { Tool, ToolCategory } from '@/lib/types';
import { ToolCard } from './ToolCard';
import { Search, X, Star } from 'lucide-react';
import { Skeleton } from '../ui/skeleton';
import { Button } from '../ui/button';
import { Separator } from '../ui/separator';

// Helper function to format category names for display
const formatCategoryName = (category: string): string => {
  if (!category) return '';
  if (category === 'Personal') return 'Personal'; // Keep 'Personal' as is
  return category.replace(/([A-Z])/g, ' $1').trim();
};

export default function DashboardClient() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ToolCategory | 'all' | 'Personal'>('all');
  const firestore = useFirestore();
  const { user } = useUser();

  // Fetch marketplace tools
  const toolsCollectionRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'tools');
  }, [firestore]);
  const { data: marketplaceTools, isLoading: isLoadingMarketplace } = useCollection<Tool>(toolsCollectionRef);

  // Fetch personal tools
  const personalToolsCollectionRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, `users/${user.uid}/personal_tools`);
  }, [firestore, user]);
  const { data: personalTools, isLoading: isLoadingPersonal } = useCollection<Tool>(personalToolsCollectionRef);

  const isLoading = isLoadingMarketplace || isLoadingPersonal;

  const allTools = useMemo(() => {
    const tools = [...(marketplaceTools || [])];
    if (personalTools) {
        // Add a 'category' to personal tools for filtering purposes
        const categorizedPersonalTools = personalTools.map(tool => ({ ...tool, category: 'Personal' as const }));
        tools.push(...categorizedPersonalTools);
    }
    return tools;
  }, [marketplaceTools, personalTools]);


  const categories = useMemo((): (ToolCategory | 'Personal')[] => {
    if (!allTools) return [];
    const uniqueCategories = new Set(allTools.map(tool => tool.category));
    const sortedCategories = Array.from(uniqueCategories).sort();
    
    // Ensure 'Personal' is always present if the user has personal tools, and move it to the front
    if (personalTools && personalTools.length > 0) {
        const personalIndex = sortedCategories.indexOf('Personal');
        if (personalIndex > -1) {
            sortedCategories.splice(personalIndex, 1);
        }
        return ['Personal', ...sortedCategories.filter(c => c !== 'Personal') as ToolCategory[]];
    }
    
    return sortedCategories.filter(c => c !== 'Personal') as ToolCategory[];
  }, [allTools, personalTools]);

  const allCategoriesForFilter: ('all' | ToolCategory | 'Personal')[] = ['all', ...categories];


  const featuredTools = useMemo(() => {
    if (!marketplaceTools) return [];
    return marketplaceTools
      .filter((tool) => tool.is_featured)
      .sort((a, b) => {
        if (a.id === 'company-intelligence') return -1;
        if (b.id === 'company-intelligence') return 1;
        return 0;
      });
  }, [marketplaceTools]);

  const filteredTools = useMemo(() => {
    if (!allTools) return [];
    
    return allTools.filter((tool) => {
      const matchesSearch = tool.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                            tool.description.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = selectedCategory === 'all' || tool.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [searchTerm, selectedCategory, allTools]);
  
  const handleClearFilters = () => {
    setSearchTerm('');
    setSelectedCategory('all');
  }

  const showClearButton = searchTerm || selectedCategory !== 'all';
  const isFiltered = searchTerm || selectedCategory !== 'all';

  return (
    <>
      <aside className="md:col-span-1 lg:col-span-1">
        <div className="sticky top-24">
          <h2 className="text-lg font-semibold mb-4 font-headline">Filters</h2>
          <div className="space-y-4">
            <div>
              <h3 className="text-md font-semibold mb-2">Categories</h3>
              <div className="flex flex-wrap gap-2">
                {isLoading ? (
                    <>
                        <Skeleton className="h-8 w-16 rounded-full" />
                        <Skeleton className="h-8 w-24 rounded-full" />
                        <Skeleton className="h-8 w-20 rounded-full" />
                    </>
                ) : (
                    allCategoriesForFilter.map((category) => (
                      <Button
                        key={category}
                        variant={selectedCategory === category ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setSelectedCategory(category)}
                        className="rounded-full capitalize"
                      >
                        {formatCategoryName(category)}
                      </Button>
                    ))
                )}
              </div>
            </div>
          </div>
        </div>
      </aside>
      
      <div className="md:col-span-3 lg:col-span-4 space-y-8">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search tools by name or description..."
            className="pl-10 w-full"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {isLoading ? (
          <div className="space-y-8">
            <div className="space-y-4">
                <Skeleton className="h-8 w-64" />
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    <Skeleton className="h-56 w-full" />
                    <Skeleton className="h-56 w-full" />
                    <Skeleton className="h-56 w-full" />
                </div>
            </div>
          </div>
        ) : (
          <>
            {/* Featured Tools Section - only shown when no filters are active */}
            {!isFiltered && featuredTools.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                    <Star className="h-6 w-6 text-amber-500" />
                    <h2 className="text-2xl font-bold font-headline text-foreground">Featured Tools</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {featuredTools.map((tool) => (
                    <ToolCard key={tool.id} tool={tool} />
                  ))}
                </div>
                <Separator className="my-8" />
              </div>
            )}

            {/* Main Tools Section */}
            <div>
                <h2 className="text-2xl font-bold font-headline text-foreground mb-4">
                  {isFiltered 
                    ? selectedCategory === 'all' ? 'Search Results' : `Results in ${formatCategoryName(selectedCategory)}`
                    : 'All Tools'
                  }
                </h2>
                {filteredTools.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredTools.map((tool) => (
                        <ToolCard key={tool.id} tool={tool} />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-16 border-2 border-dashed rounded-lg flex flex-col items-center justify-center">
                    <h3 className="text-xl font-semibold text-foreground">No Tools Found</h3>
                    <p className="text-muted-foreground mt-2 mb-4">Try adjusting your search or filter criteria.</p>
                    {showClearButton && (
                        <Button variant="outline" onClick={handleClearFilters}>
                            <X className="mr-2 h-4 w-4" />
                            Clear Filters
                        </Button>
                    )}
                  </div>
                )}
            </div>
          </>
        )}
      </div>
    </>
  );
}

    