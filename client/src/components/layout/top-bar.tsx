import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import GlobalSearch from "./global-search";
import {
  Menu,
  Plus,
  Bell,
  Table,
  Calendar,
  LayoutGrid,
  Kanban,
  ChevronRight,
  Home,
  FileText,
  Database,
  Trello
} from "lucide-react";
import { cn } from "@/lib/utils";
import NewItemModal from "@/components/modals/new-item-modal";

interface TopBarProps {
  onToggleSidebar?: () => void;
  currentView?: string;
  onViewChange?: (view: string) => void;
  showViewSwitcher?: boolean;
}

export default function TopBar({ 
  onToggleSidebar, 
  currentView = "kanban", 
  onViewChange,
  showViewSwitcher = false 
}: TopBarProps) {
  const [location] = useLocation();
  const [isNewItemModalOpen, setIsNewItemModalOpen] = useState(false);

  // Fetch workspaces for workspace context
  const { data: workspaces } = useQuery({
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

  const currentWorkspace = Array.isArray(workspaces) ? workspaces[0] : null;

  // Fetch page/board/database details for detailed breadcrumbs
  const pathSegments = location.split('/').filter(Boolean);
  const itemType = pathSegments[0];
  const itemId = pathSegments[1];
  
  const { data: itemDetails } = useQuery({
    queryKey: [itemType, itemId],
    queryFn: async () => {
      if (itemType === 'page' && itemId) {
        const response = await fetch(`/api/pages/${itemId}`, {
          credentials: 'include',
        });
        return response.ok ? response.json() : null;
      } else if (itemType === 'board' && itemId) {
        const response = await fetch(`/api/boards/${itemId}`, {
          credentials: 'include',
        });
        return response.ok ? response.json() : null;
      } else if (itemType === 'database' && itemId) {
        const response = await fetch(`/api/databases/${itemId}`, {
          credentials: 'include',
        });
        return response.ok ? response.json() : null;
      }
      return null;
    },
    enabled: !!(itemType && itemId && ['page', 'board', 'database'].includes(itemType)),
    retry: false,
  });

  // Generate enhanced breadcrumb with workspace and item details
  const generateBreadcrumb = () => {
    const breadcrumbs = [];
    
    // Workspace level
    if (currentWorkspace) {
      breadcrumbs.push({ 
        name: currentWorkspace.name, 
        href: "/", 
        icon: Home 
      });
    } else {
      breadcrumbs.push({ 
        name: "Área de Trabalho", 
        href: "/", 
        icon: Home 
      });
    }

    // Add specific item breadcrumb
    if (pathSegments.length > 0) {
      const itemType = pathSegments[0];
      
      if (itemType === "page" && itemDetails) {
        breadcrumbs.push({ 
          name: "Páginas", 
          href: "/", 
          icon: FileText 
        });
        breadcrumbs.push({ 
          name: itemDetails.title || "Untitled Page", 
          href: `/page/${itemDetails.id}`, 
          icon: null,
          isCurrentPage: true 
        });
      } else if (itemType === "board" && itemDetails) {
        breadcrumbs.push({ 
          name: "Quadros", 
          href: "/", 
          icon: Trello 
        });
        breadcrumbs.push({ 
          name: itemDetails.title || "Untitled Board", 
          href: `/board/${itemDetails.id}`, 
          icon: null,
          isCurrentPage: true 
        });
      } else if (itemType === "database" && itemDetails) {
        breadcrumbs.push({ 
          name: "Bases de Dados", 
          href: "/", 
          icon: Database 
        });
        breadcrumbs.push({ 
          name: itemDetails.name || "Untitled Database", 
          href: `/database/${itemDetails.id}`, 
          icon: null,
          isCurrentPage: true 
        });
      } else {
        // Fallback for dashboard or unknown routes
        if (location === "/") {
          breadcrumbs.push({ 
            name: "Painel", 
            href: "/", 
            icon: null,
            isCurrentPage: true 
          });
        }
      }
    }

    return breadcrumbs;
  };

  const breadcrumbs = generateBreadcrumb();

  const viewOptions = [
    { id: "kanban", name: "Quadro", icon: Kanban },
    { id: "table", name: "Tabela", icon: Table },
    { id: "calendar", name: "Calendário", icon: Calendar },
    { id: "gallery", name: "Galeria", icon: LayoutGrid },
  ];

  return (
    <header className="h-14 bg-card border-b border-border flex items-center justify-between px-6">
      <div className="flex items-center space-x-4">
        {/* Mobile menu toggle */}
        <Button
          variant="ghost"
          size="sm"
          className="lg:hidden text-muted-foreground hover:text-foreground"
          onClick={onToggleSidebar}
          data-testid="button-toggle-menu"
        >
          <Menu className="w-4 h-4" />
        </Button>

        {/* Enhanced Breadcrumb Navigation */}
        <nav className="flex items-center space-x-1 text-sm" aria-label="Breadcrumb">
          {breadcrumbs.map((crumb, index) => {
            const Icon = crumb.icon;
            return (
              <div key={`${crumb.href}-${index}`} className="flex items-center space-x-1">
                {index > 0 && (
                  <ChevronRight className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                )}
                <a
                  href={crumb.href}
                  className={cn(
                    "flex items-center space-x-1 px-2 py-1 rounded-md transition-colors hover:bg-muted",
                    crumb.isCurrentPage
                      ? "text-foreground font-medium bg-muted/50"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                  data-testid={`link-breadcrumb-${index}`}
                >
                  {Icon && <Icon className="w-3 h-3 flex-shrink-0" />}
                  <span className="truncate max-w-[200px]">{crumb.name}</span>
                </a>
              </div>
            );
          })}
        </nav>
      </div>

      <div className="flex items-center space-x-4">
        {/* Enhanced Global Search */}
        <div className="hidden md:block">
          <GlobalSearch 
            placeholder="Search pages, boards, databases..."
            workspaceId={currentWorkspace?.id}
            size="md"
            data-testid="global-search"
          />
        </div>

        {/* View Switcher */}
        {showViewSwitcher && (
          <div className="flex items-center bg-muted rounded-lg p-1">
            {viewOptions.map((option) => {
              const Icon = option.icon;
              return (
                <Button
                  key={option.id}
                  variant={currentView === option.id ? "default" : "ghost"}
                  size="sm"
                  className={cn(
                    "px-3 py-1 text-xs font-medium",
                    currentView === option.id
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                  onClick={() => onViewChange?.(option.id)}
                  data-testid={`button-view-${option.id}`}
                >
                  <Icon className="w-3 h-3 mr-1" />
                  {option.name}
                </Button>
              );
            })}
          </div>
        )}

        {/* Actions */}
        <Dialog open={isNewItemModalOpen} onOpenChange={setIsNewItemModalOpen}>
          <DialogTrigger asChild>
            <Button
              size="sm"
              className="px-4 py-2 bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90"
              data-testid="button-new-item"
            >
              <Plus className="w-4 h-4 mr-2" />
              Novo
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Criar Novo Item</DialogTitle>
            </DialogHeader>
            <NewItemModal onClose={() => setIsNewItemModalOpen(false)} />
          </DialogContent>
        </Dialog>

        {/* Notifications */}
        <Button
          variant="ghost"
          size="sm"
          className="relative text-muted-foreground hover:text-foreground"
          data-testid="button-notifications"
        >
          <Bell className="w-4 h-4" />
          <span className="absolute -top-1 -right-1 w-2 h-2 bg-destructive rounded-full"></span>
        </Button>
      </div>
    </header>
  );
}
