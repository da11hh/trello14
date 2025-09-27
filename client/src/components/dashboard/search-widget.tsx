import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, Clock, TrendingUp, FileText, Trello, Database, ArrowRight } from "lucide-react";
import WidgetWrapper from "./widget-wrapper";

export default function SearchWidget() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  // Mock recent searches - in real app this would come from user search history
  const recentSearches = [
    "design system",
    "sprint planning",
    "user research",
    "api documentation"
  ];

  // Mock trending/suggested searches - in real app this would come from analytics
  const trendingSearches = [
    { query: "dashboard design", count: 12 },
    { query: "kanban board", count: 8 },
    { query: "project roadmap", count: 6 },
    { query: "team standup", count: 4 }
  ];

  // Mock quick results - in real app this would come from search API
  const quickResults = searchQuery.length > 2 ? [
    {
      id: "1",
      title: "Dashboard Design System",
      type: "page",
      icon: "🎨",
      excerpt: "Complete design system for the dashboard interface..."
    },
    {
      id: "2", 
      title: "Sprint Planning Board",
      type: "board",
      icon: "📋",
      excerpt: "Kanban board for planning upcoming sprints..."
    },
    {
      id: "3",
      title: "User Database",
      type: "database",
      icon: "👥",
      excerpt: "Database containing user information and preferences..."
    }
  ] : [];

  const handleSearch = (query: string) => {
    if (query.trim()) {
      // TODO: Navigate to search results page or open global search
      console.log("Search for:", query);
    }
  };

  const handleQuickSearchClick = (query: string) => {
    setSearchQuery(query);
    handleSearch(query);
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "page":
        return FileText;
      case "board":
        return Trello;
      case "database":
        return Database;
      default:
        return FileText;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "page":
        return "text-primary";
      case "board":
        return "text-green-600";
      case "database":
        return "text-accent";
      default:
        return "text-muted-foreground";
    }
  };

  return (
    <WidgetWrapper title="Busca Rápida">
      <div className="space-y-4">
        {/* Search Input */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Buscar páginas, quadros, bases de dados..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => setIsSearchFocused(true)}
            onBlur={() => setTimeout(() => setIsSearchFocused(false), 200)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                handleSearch(searchQuery);
              }
            }}
            className="pl-10 pr-4"
            data-testid="search-input"
          />
          {searchQuery && (
            <Button
              variant="ghost"
              size="sm"
              className="absolute right-2 top-1/2 transform -translate-y-1/2 h-6 px-2"
              onClick={() => handleSearch(searchQuery)}
            >
              <ArrowRight className="w-3 h-3" />
            </Button>
          )}
        </div>

        {/* Quick Results */}
        {(isSearchFocused || searchQuery) && quickResults.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Resultados Rápidos
            </h4>
            {quickResults.map((result) => {
              const TypeIcon = getTypeIcon(result.type);
              const typeColor = getTypeColor(result.type);

              return (
                <div
                  key={result.id}
                  className="flex items-start space-x-3 p-2 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer"
                  onClick={() => {
                    // TODO: Navigate to result
                    console.log("Navigate to result:", result.id);
                  }}
                >
                  <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-muted flex items-center justify-center">
                    {result.icon ? (
                      <span className="text-sm">{result.icon}</span>
                    ) : (
                      <TypeIcon className={`w-4 h-4 ${typeColor}`} />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">
                      {result.title}
                    </p>
                    <p className="text-xs text-muted-foreground line-clamp-1">
                      {result.excerpt}
                    </p>
                  </div>
                  <Badge variant="secondary" className="text-xs">
                    {result.type === "database" ? "Base" : 
                     result.type === "board" ? "Quadro" : "Página"}
                  </Badge>
                </div>
              );
            })}
          </div>
        )}

        {/* Recent Searches */}
        {!searchQuery && recentSearches.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <Clock className="w-3 h-3 text-muted-foreground" />
              <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Buscas Recentes
              </h4>
            </div>
            <div className="flex flex-wrap gap-2">
              {recentSearches.map((search, index) => (
                <Button
                  key={index}
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => handleQuickSearchClick(search)}
                >
                  {search}
                </Button>
              ))}
            </div>
          </div>
        )}

        {/* Trending Searches */}
        {!searchQuery && trendingSearches.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <TrendingUp className="w-3 h-3 text-muted-foreground" />
              <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Buscas Populares
              </h4>
            </div>
            <div className="space-y-2">
              {trendingSearches.slice(0, 3).map((trend, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer"
                  onClick={() => handleQuickSearchClick(trend.query)}
                >
                  <span className="text-sm text-foreground">{trend.query}</span>
                  <Badge variant="secondary" className="text-xs">
                    {trend.count}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Search Shortcut Hint */}
        <div className="pt-3 border-t border-border">
          <p className="text-xs text-muted-foreground text-center">
            Pressione <kbd className="px-1 py-0.5 text-xs bg-muted rounded">Cmd+K</kbd> para busca avançada
          </p>
        </div>
      </div>
    </WidgetWrapper>
  );
}