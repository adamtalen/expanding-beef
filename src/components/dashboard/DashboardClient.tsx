
'use client';

import { useState, useMemo } from 'react';
import { Input } from '@/components/ui/input';
import { useCollection } from '@/firebase';
import type { Tool, ToolCategory } from '@/lib/types';
import { ToolCard } from './ToolCard';
import { Search, X } from 'lucide-react';
import { Skeleton } from '../ui/skeleton';
import { Button } from '../ui/button';
import { cn } from '@/lib/utils';

const categories: ToolCategory[] = ['Text Generation', 'Image Analysis', 'Code Helper', 'Content Summarization', 'Lead Generation'];
const allCategories: ('all' | ToolCategory)[] = ['all', ...categories];

export default function DashboardClient() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ToolCategory | 'all'>('all');
  const { data: tools, isLoading } = useCollection<Tool>('tools');

  const filteredTools = useMemo(() => {
    if (!tools) return [];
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

  return (
    <>
      <aside className="md:col-span-1 lg:col-span-1">
        <div className="sticky top-24">
          <h2 className="text-lg font-semibold mb-4 font-headline">Filters</h2>
          <div className="space-y-4">
            <div>
              <h3 className="text-md font-semibold mb-2">Categories</h3>
              <div className="flex flex-wrap gap-2">
                {allCategories.map((category) => (
                  <Button
                    key={category}
                    variant={selectedCategory === category ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setSelectedCategory(category)}
                    className="rounded-full"
                  >
                    {category === 'all' ? 'All' : category}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </aside>
      
      <div className="md:col-span-3 lg:col-span-4">
        <div className="relative mb-8">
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-64 w-full" />)}
          </div>
        ) : filteredTools.length > 0 ? (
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
  );
}
