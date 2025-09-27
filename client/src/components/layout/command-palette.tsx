import { useState, useCallback } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandSeparator,
} from "@/components/ui/command";
import {
  Home,
  FileText,
  Database,
  Trello,
  Search,
  Plus,
  Settings,
  Star,
  Clock,
  ChevronRight,
} from "lucide-react";

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface CommandItem {
  id: string;
  title: string;
  description?: string;
  icon: React.ElementType;
  action: () => void;
  keywords?: string[];
}

export default function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const [, setLocation] = useLocation();
  const [search, setSearch] = useState("");

  // Fetch data for search
  const { data: workspaces } = useQuery({
    queryKey: ["/api/workspaces"],
    retry: false,
  });

  const currentWorkspace = Array.isArray(workspaces) ? workspaces[0] : null;

  const { data: pages } = useQuery({
    queryKey: ["/api/workspaces", currentWorkspace?.id, "pages"],
    enabled: !!currentWorkspace?.id,
    retry: false,
  });

  const { data: boards } = useQuery({
    queryKey: ["/api/workspaces", currentWorkspace?.id, "boards"],
    enabled: !!currentWorkspace?.id,
    retry: false,
  });

  const navigate = useCallback(
    (path: string) => {
      setLocation(path);
      onOpenChange(false);
    },
    [setLocation, onOpenChange]
  );

  // Navigation commands
  const navigationCommands: CommandItem[] = [
    {
      id: "dashboard",
      title: "Go to Dashboard",
      description: "Navigate to main dashboard",
      icon: Home,
      action: () => navigate("/"),
      keywords: ["dashboard", "home", "painel"],
    },
  ];

  // Create commands
  const createCommands: CommandItem[] = [
    {
      id: "create-page",
      title: "Create Page",
      description: "Create a new page",
      icon: FileText,
      action: () => {
        // TODO: Open new page modal or navigate to page creation
        navigate("/");
        // Trigger new item modal with page type
      },
      keywords: ["create", "new", "page", "criar", "página"],
    },
    {
      id: "create-board",
      title: "Create Board",
      description: "Create a new Kanban board",
      icon: Trello,
      action: () => {
        // TODO: Open new board modal or navigate to board creation
        navigate("/");
        // Trigger new item modal with board type
      },
      keywords: ["create", "new", "board", "kanban", "criar", "quadro"],
    },
    {
      id: "create-database",
      title: "Create Database",
      description: "Create a new database",
      icon: Database,
      action: () => {
        // TODO: Open new database modal or navigate to database creation
        navigate("/");
        // Trigger new item modal with database type
      },
      keywords: ["create", "new", "database", "criar", "base", "dados"],
    },
  ];

  // Settings commands
  const settingsCommands: CommandItem[] = [
    {
      id: "settings",
      title: "Settings",
      description: "Open settings",
      icon: Settings,
      action: () => {
        // TODO: Navigate to settings when available
        console.log("Open settings");
      },
      keywords: ["settings", "preferences", "configurações"],
    },
  ];

  // Dynamic page commands
  const pageCommands: CommandItem[] = 
    pages && Array.isArray(pages)
      ? pages.slice(0, 8).map((page: any) => ({
          id: `page-${page.id}`,
          title: page.title,
          description: `Open page: ${page.title}`,
          icon: FileText,
          action: () => navigate(`/page/${page.id}`),
          keywords: ["page", "página", page.title.toLowerCase()],
        }))
      : [];

  // Dynamic board commands
  const boardCommands: CommandItem[] =
    boards && Array.isArray(boards)
      ? boards.slice(0, 8).map((board: any) => ({
          id: `board-${board.id}`,
          title: board.title,
          description: `Open board: ${board.title}`,
          icon: Trello,
          action: () => navigate(`/board/${board.id}`),
          keywords: ["board", "quadro", board.title.toLowerCase()],
        }))
      : [];

  // Filter commands based on search
  const filterCommands = (commands: CommandItem[]) => {
    if (!search) return commands;
    
    const searchLower = search.toLowerCase();
    return commands.filter(
      (command) =>
        command.title.toLowerCase().includes(searchLower) ||
        command.description?.toLowerCase().includes(searchLower) ||
        command.keywords?.some((keyword) => keyword.includes(searchLower))
    );
  };

  const filteredNavigationCommands = filterCommands(navigationCommands);
  const filteredCreateCommands = filterCommands(createCommands);
  const filteredPageCommands = filterCommands(pageCommands);
  const filteredBoardCommands = filterCommands(boardCommands);
  const filteredSettingsCommands = filterCommands(settingsCommands);

  const hasResults = 
    filteredNavigationCommands.length > 0 ||
    filteredCreateCommands.length > 0 ||
    filteredPageCommands.length > 0 ||
    filteredBoardCommands.length > 0 ||
    filteredSettingsCommands.length > 0;

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput
        placeholder="Type a command or search..."
        value={search}
        onValueChange={setSearch}
      />
      <CommandList>
        {!hasResults && (
          <CommandEmpty>
            No results found for "{search}"
          </CommandEmpty>
        )}

        {filteredNavigationCommands.length > 0 && (
          <CommandGroup heading="Navigation">
            {filteredNavigationCommands.map((command) => {
              const Icon = command.icon;
              return (
                <CommandItem
                  key={command.id}
                  onSelect={command.action}
                  className="flex items-center space-x-2"
                >
                  <Icon className="w-4 h-4" />
                  <div className="flex-1">
                    <div className="font-medium">{command.title}</div>
                    {command.description && (
                      <div className="text-xs text-muted-foreground">
                        {command.description}
                      </div>
                    )}
                  </div>
                </CommandItem>
              );
            })}
          </CommandGroup>
        )}

        {filteredCreateCommands.length > 0 && (
          <>
            {filteredNavigationCommands.length > 0 && <CommandSeparator />}
            <CommandGroup heading="Create">
              {filteredCreateCommands.map((command) => {
                const Icon = command.icon;
                return (
                  <CommandItem
                    key={command.id}
                    onSelect={command.action}
                    className="flex items-center space-x-2"
                  >
                    <Icon className="w-4 h-4" />
                    <div className="flex-1">
                      <div className="font-medium">{command.title}</div>
                      {command.description && (
                        <div className="text-xs text-muted-foreground">
                          {command.description}
                        </div>
                      )}
                    </div>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </>
        )}

        {filteredPageCommands.length > 0 && (
          <>
            {(filteredNavigationCommands.length > 0 || filteredCreateCommands.length > 0) && (
              <CommandSeparator />
            )}
            <CommandGroup heading="Pages">
              {filteredPageCommands.map((command) => {
                const Icon = command.icon;
                return (
                  <CommandItem
                    key={command.id}
                    onSelect={command.action}
                    className="flex items-center space-x-2"
                  >
                    <Icon className="w-4 h-4" />
                    <div className="flex-1">
                      <div className="font-medium">{command.title}</div>
                      <div className="text-xs text-muted-foreground">Page</div>
                    </div>
                    <ChevronRight className="w-3 h-3 text-muted-foreground" />
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </>
        )}

        {filteredBoardCommands.length > 0 && (
          <>
            {(filteredNavigationCommands.length > 0 || 
              filteredCreateCommands.length > 0 || 
              filteredPageCommands.length > 0) && <CommandSeparator />}
            <CommandGroup heading="Boards">
              {filteredBoardCommands.map((command) => {
                const Icon = command.icon;
                return (
                  <CommandItem
                    key={command.id}
                    onSelect={command.action}
                    className="flex items-center space-x-2"
                  >
                    <Icon className="w-4 h-4" />
                    <div className="flex-1">
                      <div className="font-medium">{command.title}</div>
                      <div className="text-xs text-muted-foreground">Board</div>
                    </div>
                    <ChevronRight className="w-3 h-3 text-muted-foreground" />
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </>
        )}

        {filteredSettingsCommands.length > 0 && (
          <>
            {(filteredNavigationCommands.length > 0 || 
              filteredCreateCommands.length > 0 || 
              filteredPageCommands.length > 0 || 
              filteredBoardCommands.length > 0) && <CommandSeparator />}
            <CommandGroup heading="Settings">
              {filteredSettingsCommands.map((command) => {
                const Icon = command.icon;
                return (
                  <CommandItem
                    key={command.id}
                    onSelect={command.action}
                    className="flex items-center space-x-2"
                  >
                    <Icon className="w-4 h-4" />
                    <div className="flex-1">
                      <div className="font-medium">{command.title}</div>
                      {command.description && (
                        <div className="text-xs text-muted-foreground">
                          {command.description}
                        </div>
                      )}
                    </div>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </>
        )}
      </CommandList>
    </CommandDialog>
  );
}