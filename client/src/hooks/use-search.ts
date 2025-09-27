import { useState, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api";
import type { Page, Board, Database } from "@/types";

export interface SearchResults {
  pages: Page[];
  boards: Board[];
  databases: Database[];
  totalResults: number;
}

interface UseSearchOptions {
  workspaceId?: string;
  type?: 'all' | 'pages' | 'boards' | 'databases';
  limit?: number;
  enabled?: boolean;
}

export function useSearch(query: string, options: UseSearchOptions = {}) {
  const {
    workspaceId,
    type = 'all',
    limit = 20,
    enabled = true
  } = options;

  const queryKey = ['search', query, workspaceId, type, limit];
  
  const {
    data,
    isLoading,
    isError,
    error
  } = useQuery<SearchResults>({
    queryKey,
    queryFn: async () => {
      if (!query || query.trim().length < 2) {
        return { pages: [], boards: [], databases: [], totalResults: 0 };
      }

      const params = new URLSearchParams({
        q: query.trim(),
        type,
        limit: limit.toString(),
      });

      if (workspaceId) {
        params.append('workspaceId', workspaceId);
      }

      return apiRequest('GET', `/api/search?${params.toString()}`);
    },
    enabled: enabled && query.trim().length >= 2,
    staleTime: 1000 * 30, // 30 seconds
    retry: false,
  });

  return {
    results: data ?? { pages: [], boards: [], databases: [], totalResults: 0 },
    isLoading,
    isError,
    error,
  };
}

export function useDebouncedSearch(
  initialQuery: string = '',
  options: UseSearchOptions = {},
  debounceMs: number = 300
) {
  const [query, setQuery] = useState(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery);

  const updateQuery = useCallback((newQuery: string) => {
    setQuery(newQuery);
    
    const timer = setTimeout(() => {
      setDebouncedQuery(newQuery);
    }, debounceMs);

    return () => clearTimeout(timer);
  }, [debounceMs]);

  const searchResults = useSearch(debouncedQuery, options);

  return {
    query,
    updateQuery,
    ...searchResults,
  };
}