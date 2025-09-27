import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Calendar, Clock, FileText, Trello, CheckCircle, AlertCircle } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import WidgetWrapper from "./widget-wrapper";
import type { Workspace, Page, Board } from "@/types";

interface WorkItem {
  id: string;
  title: string;
  type: "page" | "task" | "board";
  status: "in_progress" | "review" | "done";
  priority: "low" | "medium" | "high";
  dueDate?: Date;
  progress?: number;
  href: string;
}

const priorityColors = {
  low: "bg-green-100 text-green-800",
  medium: "bg-yellow-100 text-yellow-800", 
  high: "bg-red-100 text-red-800"
};

const statusIcons = {
  in_progress: Clock,
  review: AlertCircle,
  done: CheckCircle
};

const statusColors = {
  in_progress: "text-blue-600",
  review: "text-orange-600",
  done: "text-green-600"
};

export default function MyWorkWidget() {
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

  // Fetch pages and boards for current workspace
  const { data: pages, isLoading: pagesLoading } = useQuery<Page[]>({
    queryKey: ["/api/workspaces", currentWorkspace?.id, "pages"],
    queryFn: async () => {
      const response = await fetch(`/api/workspaces/${currentWorkspace?.id}/pages`, {
        credentials: 'include',
      });
      if (!response.ok) {
        // Return empty array if endpoint doesn't exist rather than throwing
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
        // Return empty array if endpoint doesn't exist rather than throwing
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

  const isLoading = pagesLoading || boardsLoading;

  // Mock work items - in real app this would come from assignments, recent edits, etc.
  const mockWorkItems: WorkItem[] = [
    {
      id: "1",
      title: "Finalizar documentação do projeto",
      type: "page",
      status: "in_progress",
      priority: "high",
      dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), // 2 days from now
      progress: 75,
      href: pages?.[0] ? `/page/${pages[0].id}` : "/dashboard"
    },
    {
      id: "2",
      title: "Revisar design do dashboard",
      type: "task",
      status: "review",
      priority: "medium",
      dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), // 5 days from now
      href: boards?.[0] ? `/board/${boards[0].id}` : "/dashboard"
    },
    {
      id: "3",
      title: "Sprint Planning Board",
      type: "board",
      status: "in_progress", 
      priority: "medium",
      progress: 60,
      href: boards?.[0] ? `/board/${boards[0].id}` : "/dashboard"
    },
    {
      id: "4",
      title: "User Research Notes",
      type: "page",
      status: "done",
      priority: "low",
      href: pages?.[1] ? `/page/${pages[1].id}` : "/dashboard"
    }
  ];

  const inProgressItems = mockWorkItems.filter(item => item.status === "in_progress");
  const reviewItems = mockWorkItems.filter(item => item.status === "review");
  const totalProgress = Math.round(
    mockWorkItems.reduce((acc, item) => acc + (item.progress || 0), 0) / mockWorkItems.length
  );

  const handleViewAll = () => {
    // TODO: Navigate to dedicated my work page
    console.log("View all work items");
  };

  return (
    <WidgetWrapper
      title="Meu Trabalho"
      loading={isLoading}
      action={{ label: "Ver Tudo", onClick: handleViewAll }}
      size="large"
    >
      <div className="space-y-6">
        {/* Progress Overview */}
        <div className="p-4 rounded-lg bg-muted/30">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-foreground">Progresso Geral</span>
            <span className="text-sm text-muted-foreground">{totalProgress}%</span>
          </div>
          <Progress value={totalProgress} className="h-2" />
          <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground">
            <span>{inProgressItems.length} em andamento</span>
            <span>{reviewItems.length} em revisão</span>
          </div>
        </div>

        {/* Work Items */}
        <div className="space-y-3">
          {mockWorkItems.slice(0, 4).map((item) => {
            const StatusIcon = statusIcons[item.status];
            const typeIcon = item.type === "page" ? FileText : item.type === "board" ? Trello : FileText;
            const TypeIcon = typeIcon;

            return (
              <div
                key={item.id}
                className="p-3 rounded-lg border border-border hover:bg-muted/50 transition-colors cursor-pointer group"
                onClick={() => {
                  // TODO: Navigate to item
                  console.log(`Navigate to ${item.href}`);
                }}
              >
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-muted flex items-center justify-center">
                    <TypeIcon className="w-4 h-4 text-muted-foreground" />
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2 mb-1">
                      <h4 className="text-sm font-medium text-foreground truncate">
                        {item.title}
                      </h4>
                      <div className="flex items-center space-x-1">
                        <StatusIcon className={`w-3 h-3 ${statusColors[item.status]}`} />
                        <Badge variant="secondary" className={`text-xs ${priorityColors[item.priority]}`}>
                          {item.priority === "high" ? "Alta" : item.priority === "medium" ? "Média" : "Baixa"}
                        </Badge>
                      </div>
                    </div>

                    {item.progress !== undefined && (
                      <div className="mb-2">
                        <Progress value={item.progress} className="h-1" />
                      </div>
                    )}

                    <div className="flex items-center space-x-3 text-xs text-muted-foreground">
                      <span className="capitalize">{item.status.replace("_", " ")}</span>
                      {item.dueDate && (
                        <div className="flex items-center space-x-1">
                          <Calendar className="w-3 h-3" />
                          <span>
                            {formatDistanceToNow(item.dueDate, {
                              addSuffix: true,
                              locale: ptBR
                            })}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {mockWorkItems.length === 0 && (
          <div className="text-center py-6">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
              <CheckCircle className="w-8 h-8 text-muted-foreground" />
            </div>
            <p className="text-sm text-muted-foreground">Nenhum trabalho atribuído</p>
            <p className="text-xs text-muted-foreground mt-1">
              Quando você for atribuído a tarefas, elas aparecerão aqui
            </p>
          </div>
        )}
      </div>
    </WidgetWrapper>
  );
}