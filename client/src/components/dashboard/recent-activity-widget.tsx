import { useQuery } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { FileText, Trello, Database, MessageCircle, User, ExternalLink } from "lucide-react";
import WidgetWrapper from "./widget-wrapper";
import type { Activity, Workspace } from "@/types";

const activityIcons = {
  page_created: FileText,
  page_updated: FileText,
  board_created: Trello,
  board_updated: Trello,
  card_created: Trello,
  card_updated: Trello,
  database_created: Database,
  database_updated: Database,
  comment_created: MessageCircle,
  workspace_created: User,
  workspace_updated: User,
  member_added: User,
  member_removed: User
} as const;

const activityColors = {
  page_created: "text-primary",
  page_updated: "text-primary",
  board_created: "text-green-600",
  board_updated: "text-green-600",
  card_created: "text-green-600",
  card_updated: "text-green-600",
  database_created: "text-accent",
  database_updated: "text-accent",
  comment_created: "text-blue-600",
  workspace_created: "text-purple-600",
  workspace_updated: "text-purple-600",
  member_added: "text-purple-600",
  member_removed: "text-red-600"
} as const;

export default function RecentActivityWidget() {
  // Fetch workspaces to get current workspace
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

  // Fetch activities for current workspace
  const { data: activities, isLoading, error } = useQuery<Activity[]>({
    queryKey: ["/api/workspaces", currentWorkspace?.id, "activities"],
    queryFn: async () => {
      const response = await fetch(`/api/workspaces/${currentWorkspace?.id}/activities`, {
        credentials: 'include',
      });
      if (!response.ok) {
        // Return empty array if endpoint doesn't exist rather than throwing
        if (response.status === 404) {
          return [];
        }
        throw new Error(`Failed to fetch activities: ${response.status}`);
      }
      return response.json();
    },
    enabled: !!currentWorkspace?.id,
    retry: false,
  });

  const getActivityIcon = (type: string) => {
    const IconComponent = activityIcons[type as keyof typeof activityIcons] || FileText;
    const colorClass = activityColors[type as keyof typeof activityColors] || "text-muted-foreground";
    return <IconComponent className={`w-4 h-4 ${colorClass}`} />;
  };

  const handleSeeMore = () => {
    // TODO: Open activity history modal or navigate to activity page
    console.log("See more activities");
  };

  const recentActivities = activities?.slice(0, 6) || [];

  return (
    <WidgetWrapper
      title="Atividade Recente"
      loading={isLoading}
      error={error ? "Erro ao carregar atividades" : undefined}
      action={{ label: "Ver Tudo", onClick: handleSeeMore }}
    >
      <div className="space-y-4">
        {recentActivities.length === 0 ? (
          <div className="text-center py-6">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
              <FileText className="w-8 h-8 text-muted-foreground" />
            </div>
            <p className="text-sm text-muted-foreground">Nenhuma atividade recente</p>
            <p className="text-xs text-muted-foreground mt-1">
              Comece criando uma página ou quadro
            </p>
          </div>
        ) : (
          <>
            {recentActivities.map((activity) => (
              <div
                key={activity.id}
                className="flex items-start space-x-3 p-2 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer group"
                data-testid={`activity-item-${activity.id}`}
              >
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                  {getActivityIcon(activity.type)}
                </div>
                
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-foreground font-medium line-clamp-2">
                    {activity.description}
                  </p>
                  <div className="flex items-center mt-1 space-x-2">
                    <span className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(activity.createdAt), {
                        addSuffix: true,
                        locale: ptBR
                      })}
                    </span>
                    {activity.entityType && (
                      <span className="text-xs text-muted-foreground">
                        • {activity.entityType}
                      </span>
                    )}
                  </div>
                </div>

                <Button
                  variant="ghost"
                  size="sm"
                  className="w-6 h-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <ExternalLink className="w-3 h-3" />
                </Button>
              </div>
            ))}

            {activities && activities.length > 6 && (
              <Button
                variant="ghost"
                size="sm"
                className="w-full mt-3"
                onClick={handleSeeMore}
              >
                Ver mais {activities.length - 6} atividades
              </Button>
            )}
          </>
        )}
      </div>
    </WidgetWrapper>
  );
}