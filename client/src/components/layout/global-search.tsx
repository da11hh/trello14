import { useState, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { useDebouncedSearch } from "@/hooks/use-search";
import {
  Search,
  FileText,
  Database,
  Trello,
  ChevronRight,
  Clock,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface GlobalSearchProps {
  placeholder?: string;
  workspaceId?: string;
  className?: string;
  size?: "sm" | "md" | "lg";
}

export default function GlobalSearch({
  placeholder = "Search...",
  workspaceId,
  className,
  size = "md",
}: GlobalSearchProps) {
  const [, setLocation] = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);

  const { query, updateQuery, results, isLoading } = useDebouncedSearch('', {
    workspaceId,
    enabled: isOpen,
  });

  const allResults = [
    ...results.pages.map(page => ({
      id: page.id,
      title: page.title,
      type: 'page' as const,
      icon: page.icon || '📄',
      href: `/page/${page.id}`,
      updatedAt: page.updatedAt,
    })),
    ...results.boards.map(board => ({
      id: board.id,
      title: board.title,
      type: 'board' as const,
      icon: '📋',
      href: `/board/${board.id}`,
      updatedAt: board.updatedAt,
    })),
    ...results.databases.map(db => ({
      id: db.id,
      title: db.name,
      type: 'database' as const,
      icon: '🗃️',
      href: `/database/${db.id}`,
      updatedAt: db.updatedAt,
    })),
  ].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;

      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          setSelectedIndex(prev => 
            prev < allResults.length - 1 ? prev + 1 : prev
          );
          break;
        case 'ArrowUp':
          e.preventDefault();
          setSelectedIndex(prev => prev > 0 ? prev - 1 : -1);
          break;
        case 'Enter':
          e.preventDefault();
          if (selectedIndex >= 0 && selectedIndex < allResults.length) {
            const selectedResult = allResults[selectedIndex];
            setLocation(selectedResult.href);
            setIsOpen(false);
            updateQuery('');
            setSelectedIndex(-1);
          }
          break;
        case 'Escape':
          setIsOpen(false);
          updateQuery('');
          setSelectedIndex(-1);
          inputRef.current?.blur();
          break;
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, selectedIndex, allResults, setLocation, updateQuery]);

  // Reset selected index when results change
  useEffect(() => {
    setSelectedIndex(-1);
  }, [results]);

  const handleItemClick = (href: string) => {
    setLocation(href);
    setIsOpen(false);
    updateQuery('');
    setSelectedIndex(-1);
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'page':
        return FileText;
      case 'board':
        return Trello;
      case 'database':
        return Database;
      default:
        return FileText;
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'page':
        return 'Page';
      case 'board':
        return 'Board';
      case 'database':
        return 'Database';
      default:
        return type;
    }
  };

  const inputSizeClasses = {
    sm: "w-48 pl-8 pr-4 py-1 text-sm",
    md: "w-64 pl-10 pr-4 py-2 text-sm",
    lg: "w-80 pl-10 pr-4 py-2",
  };

  const iconSizeClasses = {
    sm: "left-2 top-2 w-3 h-3",
    md: "left-3 top-3 w-4 h-4",
    lg: "left-3 top-3 w-5 h-5",
  };

  return (
    <div className={cn("relative", className)}>
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <div className="relative">
            <Input
              ref={inputRef}
              type="text"
              placeholder={placeholder}
              value={query}
              onChange={(e) => updateQuery(e.target.value)}
              onFocus={() => setIsOpen(true)}
              className={cn(
                "bg-muted border-input transition-colors focus:bg-background",
                inputSizeClasses[size]
              )}
            />
            <Search 
              className={cn(
                "absolute text-muted-foreground",
                iconSizeClasses[size]
              )}
            />
          </div>
        </PopoverTrigger>
        
        {isOpen && (query.length >= 2 || allResults.length > 0) && (
          <PopoverContent 
            className="w-[400px] p-0" 
            align="start"
            side="bottom"
            sideOffset={4}
          >
            <div className="p-3 border-b">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">
                  {isLoading ? "Searching..." : `${results.totalResults} results`}
                </span>
                {query.length < 2 && (
                  <span className="text-xs text-muted-foreground">
                    Type at least 2 characters
                  </span>
                )}
              </div>
            </div>

            <div className="max-h-[300px] overflow-y-auto">
              {allResults.length > 0 ? (
                <div className="p-2">
                  {allResults.map((result, index) => {
                    const Icon = getTypeIcon(result.type);
                    return (
                      <Button
                        key={result.id}
                        variant="ghost"
                        className={cn(
                          "w-full h-auto p-3 justify-start text-left hover:bg-accent",
                          selectedIndex === index && "bg-accent"
                        )}
                        onClick={() => handleItemClick(result.href)}
                      >
                        <div className="flex items-center space-x-3 w-full">
                          <div className="flex-shrink-0">
                            <Icon className="w-4 h-4 text-muted-foreground" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center space-x-2">
                              <span className="font-medium truncate">
                                {result.title}
                              </span>
                              <Badge 
                                variant="secondary" 
                                className="text-xs px-1.5 py-0.5"
                              >
                                {getTypeLabel(result.type)}
                              </Badge>
                            </div>
                            <div className="flex items-center space-x-1 mt-1 text-xs text-muted-foreground">
                              <Clock className="w-3 h-3" />
                              <span>
                                {new Date(result.updatedAt).toLocaleDateString()}
                              </span>
                            </div>
                          </div>
                          <ChevronRight className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                        </div>
                      </Button>
                    );
                  })}
                </div>
              ) : query.length >= 2 && !isLoading ? (
                <div className="p-8 text-center text-muted-foreground">
                  <Search className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No results found for "{query}"</p>
                </div>
              ) : null}
            </div>

            {allResults.length > 0 && (
              <div className="p-2 border-t bg-muted/50">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Use ↑↓ to navigate</span>
                  <span>Press Enter to open</span>
                </div>
              </div>
            )}
          </PopoverContent>
        )}
      </Popover>
    </div>
  );
}