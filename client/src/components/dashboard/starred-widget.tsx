import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { FileText, Trello, Database, Star, MoreHorizontal, Grip } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import WidgetWrapper from "./widget-wrapper";
import type { Workspace, Page, Board, Database as DatabaseType } from "@/types";

interface StarredItem {
  id: string;
  title: string;
  type: "page" | "board" | "database";
  href: string;
  icon?: string;
  isFavorited: boolean;
  lastAccessed?: Date;
}

export default function StarredWidget() {
  const [draggedItem, setDraggedItem] = useState<string | null>(null);
  const queryClient = useQueryClient();

  // Fetch workspaces
  const { data: workspaces } = useQuery<Workspace[]>({
    queryKey: ["/api/workspaces"],
    queryFn: async () => {
      const response = await fetch('/api/workspaces', {
        credentials: 'include',
      });
      if (!response.ok) {
        throw new Error(`Failed to fetch workspaces: ${response.status}`);
      }
      return response.json();
    },
    retry: false,
  });

  const currentWorkspace = workspaces?.[0];

  // Fetch pages, boards, and databases
  const { data: pages, isLoading: pagesLoading } = useQuery<Page[]>({
    queryKey: ["/api/workspaces", currentWorkspace?.id, "pages"],
    queryFn: async () => {
      const response = await fetch(`/api/workspaces/${currentWorkspace?.id}/pages`, {
        credentials: 'include',
      });
      if (!response.ok) {
        if (response.status === 404) {
          return [];
        }
        throw new Error(`Failed to fetch pages: ${response.status}`);
      }
      return response.json();
    },
    enabled: !!currentWorkspace?.id,
    retry: false,
  });

  const { data: boards, isLoading: boardsLoading } = useQuery<Board[]>({
    queryKey: ["/api/workspaces", currentWorkspace?.id, "boards"],
    queryFn: async () => {
      const response = await fetch(`/api/workspaces/${currentWorkspace?.id}/boards`, {
        credentials: 'include',
      });
      if (!response.ok) {
        if (response.status === 404) {
          return [];
        }
        throw new Error(`Failed to fetch boards: ${response.status}`);
      }
      return response.json();
    },
    enabled: !!currentWorkspace?.id,
    retry: false,
  });

  const { data: databases, isLoading: databasesLoading } = useQuery<DatabaseType[]>({
    queryKey: ["/api/workspaces", currentWorkspace?.id, "databases"],
    queryFn: async () => {
      const response = await fetch(`/api/workspaces/${currentWorkspace?.id}/databases`, {
        credentials: 'include',
      });
      if (!response.ok) {
        if (response.status === 404) {
          return [];
        }
        throw new Error(`Failed to fetch databases: ${response.status}`);
      }
      return response.json();
    },
    enabled: !!currentWorkspace?.id,
    retry: false,
  });

  const isLoading = pagesLoading || boardsLoading || databasesLoading;

  // Mock starred items - in real app this would come from user preferences API
  const starredItems: StarredItem[] = [
    ...(pages?.slice(0, 2).map(page => ({
      id: page.id,
      title: page.title,
      type: "page" as const,
      href: `/page/${page.id}`,
      icon: page.icon || "📄",
      isFavorited: true,
      lastAccessed: new Date(page.updatedAt)
    })) || []),
    ...(boards?.slice(0, 1).map(board => ({
      id: board.id,
      title: board.title,
      type: "board" as const,
      href: `/board/${board.id}`,
      icon: "📋",
      isFavorited: true,
      lastAccessed: new Date(board.updatedAt)
    })) || []),
    ...(databases?.slice(0, 1).map(database => ({
      id: database.id,
      title: database.name,
      type: "database" as const,
      href: `/database/${database.id}`,
      icon: "🗄️",
      isFavorited: true,
      lastAccessed: new Date(database.updatedAt)
    })) || [])
  ];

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

  const handleUnstar = (itemId: string) => {
    // TODO: API call to unstar item
    console.log("Unstar item:", itemId);
    // queryClient.invalidateQueries({ queryKey: ["starred-items"] });
  };

  const handleNavigate = (href: string) => {
    // TODO: Navigate to item
    console.log("Navigate to:", href);
  };

  const handleDragStart = (e: React.DragEvent, itemId: string) => {
    setDraggedItem(itemId);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    if (draggedItem && draggedItem !== targetId) {
      // TODO: API call to reorder starred items
      console.log("Reorder:", draggedItem, "to position of", targetId);
    }
    setDraggedItem(null);
  };

  return (
    <WidgetWrapper
      title="Favoritos"
      action={{ label: "Gerenciar", onClick: () => console.log("Manage favorites") }}
    >
      <div className="space-y-2">
        {starredItems.length === 0 ? (
          <div className="text-center py-6">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
              <Star className="w-8 h-8 text-muted-foreground" />
            </div>
            <p className="text-sm text-muted-foreground">Nenhum item favoritado</p>
            <p className="text-xs text-muted-foreground mt-1">
              Clique na estrela para adicionar páginas, quadros ou bases de dados aqui
            </p>
          </div>
        ) : (
          starredItems.map((item) => {
            const TypeIcon = getTypeIcon(item.type);
            const typeColor = getTypeColor(item.type);

            return (
              <div
                key={item.id}
                draggable
                onDragStart={(e) => handleDragStart(e, item.id)}
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, item.id)}
                className={`flex items-center space-x-3 p-3 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer group ${
                  draggedItem === item.id ? "opacity-50" : ""
                }`}
                onClick={() => handleNavigate(item.href)}
              >
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-6 h-6 p-0 cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 transition-opacity"
                  onMouseDown={(e) => e.stopPropagation()}
                >
                  <Grip className="w-3 h-3 text-muted-foreground" />
                </Button>

                <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-muted flex items-center justify-center">
                  {item.icon ? (
                    <span className="text-sm">{item.icon}</span>
                  ) : (
                    <TypeIcon className={`w-4 h-4 ${typeColor}`} />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {item.title}
                  </p>
                  <p className="text-xs text-muted-foreground capitalize">
                    {item.type === "database" ? "Base de dados" : 
                     item.type === "board" ? "Quadro" : "Página"}
                  </p>
                </div>

                <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-6 h-6 p-0"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleUnstar(item.id);
                    }}
                  >
                    <Star className="w-3 h-3 text-yellow-500 fill-current" />
                  </Button>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="w-6 h-6 p-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <MoreHorizontal className="w-3 h-3" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => handleNavigate(item.href)}>
                        Abrir
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleUnstar(item.id)}>
                        Remover dos favoritos
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            );
          })
        )}

        {starredItems.length > 0 && (
          <div className="pt-2 border-t border-border">
            <p className="text-xs text-muted-foreground text-center">
              Arraste para reordenar • {starredItems.length} items
            </p>
          </div>
        )}
      </div>
    </WidgetWrapper>
  );
}