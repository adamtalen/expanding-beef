'use client';

import { useState, useMemo } from 'react';
import { Input } from '@/components/ui/input';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import type { Tool, ToolCategory } from '@/lib/types';
import { ToolCard } from './ToolCard';
import { Search, X, Star } from 'lucide-react';
import { Skeleton } from '../ui/skeleton';
import { Button } from '../ui/button';
import { Separator } from '../ui/separator';

// Helper function to format category names for display
const formatCategoryName = (category: ToolCategory): string => {
  if (!category) return '';
  return category.replace(/([A-Z])/g, ' $1').trim();
};

export default function DashboardClient() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ToolCategory | 'all'>('all');
  const firestore = useFirestore();

  const toolsCollectionRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'tools');
  }, [firestore]);

  const { data: tools, isLoading } = useCollection<Tool>(toolsCollectionRef);

  const categories = useMemo((): ToolCategory[] => {
    if (!tools) return [];
    // Create a Set of unique categories from the tools data
    const uniqueCategories = new Set(tools.map(tool => tool.category));
    return Array.from(uniqueCategories).sort(); // Sort categories alphabetically
  }, [tools]);

  const allCategories: ('all' | ToolCategory)[] = ['all', ...categories];

  const featuredTools = useMemo(() => {
    if (!tools) return [];
    // Sort to ensure 'company-intelligence' is always first if it's featured
    return tools
      .filter((tool) => tool.is_featured)
      .sort((a, b) => {
        if (a.id === 'company-intelligence') return -1;
        if (b.id === 'company-intelligence') return 1;
        return 0;
      });
  }, [tools]);

  const filteredTools = useMemo(() => {
    if (!tools) return [];
    
    // Always filter from the complete list of tools.
    return tools.filter((tool) => {
      const matchesSearch = tool.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                            tool.description.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = selectedCategory === 'all' || tool.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [searchTerm, selectedCategory, tools]);
  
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
                    allCategories.map((category) => (
                      <Button
                        key={category}
                        variant={selectedCategory === category ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setSelectedCategory(category)}
                        className="rounded-full capitalize"
                      >
                        {category === 'all' ? 'All' : formatCategoryName(category)}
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
            <div className="space-y-4">
                <Skeleton className="h-8 w-48" />
                 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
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
                    {/* Render only non-featured tools if no filter is active */}
                    {isFiltered ? (
                        filteredTools.map((tool) => (
                          <ToolCard key={tool.id} tool={tool} />
                        ))
                    ) : (
                        tools?.filter(tool => !tool.is_featured).map((tool) => (
                          <ToolCard key={tool.id} tool={tool} />
                        ))
                    )}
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
