import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { FileText, Trello, Database, Users, Activity, TrendingUp } from "lucide-react";
import WidgetWrapper from "./widget-wrapper";
import type { Workspace, Page, Board, Database as DatabaseType } from "@/types";

interface StatItemProps {
  icon: React.ComponentType<any>;
  label: string;
  value: number;
  trend?: number;
  color: string;
}

function StatItem({ icon: Icon, label, value, trend, color }: StatItemProps) {
  return (
    <div className="flex items-center space-x-3 p-3 rounded-lg bg-muted/30">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${color}`}>
        <Icon className="w-5 h-5 text-white" />
      </div>
      <div className="flex-1">
        <p className="text-lg font-semibold text-foreground">{value}</p>
        <p className="text-sm text-muted-foreground">{label}</p>
        {trend !== undefined && (
          <div className="flex items-center mt-1">
            <TrendingUp className="w-3 h-3 text-green-500 mr-1" />
            <span className="text-xs text-green-500">+{trend}% esta semana</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default function WorkspaceOverviewWidget() {
  // Fetch workspaces
  const { data: workspaces, isLoading: workspacesLoading } = useQuery<Workspace[]>({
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

  // Fetch pages, boards, and databases for the current workspace
  const { data: pages } = useQuery<Page[]>({
    queryKey: ["/api/workspaces", currentWorkspace?.id, "pages"],
    queryFn: async () => {
      const response = await fetch(`/api/workspaces/${currentWorkspace?.id}/pages`, {
        credentials: 'include',
      });
      if (!response.ok) {
        throw new Error(`Failed to fetch pages: ${response.status}`);
      }
      return response.json();
    },
    enabled: !!currentWorkspace?.id,
    retry: false,
  });

  const { data: boards } = useQuery<Board[]>({
    queryKey: ["/api/workspaces", currentWorkspace?.id, "boards"],
    queryFn: async () => {
      const response = await fetch(`/api/workspaces/${currentWorkspace?.id}/boards`, {
        credentials: 'include',
      });
      if (!response.ok) {
        throw new Error(`Failed to fetch boards: ${response.status}`);
      }
      return response.json();
    },
    enabled: !!currentWorkspace?.id,
    retry: false,
  });

  const { data: databases } = useQuery<DatabaseType[]>({
    queryKey: ["/api/workspaces", currentWorkspace?.id, "databases"],
    queryFn: async () => {
      const response = await fetch(`/api/workspaces/${currentWorkspace?.id}/databases`, {
        credentials: 'include',
      });
      if (!response.ok) {
        throw new Error(`Failed to fetch databases: ${response.status}`);
      }
      return response.json();
    },
    enabled: !!currentWorkspace?.id,
    retry: false,
  });

  const stats = [
    {
      icon: FileText,
      label: "Páginas",
      value: pages?.length || 0,
      trend: 12,
      color: "bg-primary"
    },
    {
      icon: Trello,
      label: "Quadros",
      value: boards?.length || 0,
      trend: 8,
      color: "bg-green-600"
    },
    {
      icon: Database,
      label: "Bases de Dados",
      value: databases?.length || 0,
      trend: 5,
      color: "bg-accent"
    },
    {
      icon: Users,
      label: "Membros",
      value: 3, // Mock data - would come from workspace members API
      color: "bg-purple-600"
    }
  ];

  // Mock workspace members - in real app would come from API
  const members = [
    {
      id: "1",
      name: "João Silva",
      avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=1",
      role: "Owner"
    },
    {
      id: "2", 
      name: "Maria Santos",
      avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=2",
      role: "Admin"
    },
    {
      id: "3",
      name: "Pedro Costa",
      avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=3",
      role: "Member"
    }
  ];

  return (
    <WidgetWrapper
      title={currentWorkspace?.name || "Workspace"}
      loading={workspacesLoading}
      size="large"
    >
      <div className="space-y-6">
        {/* Workspace Description */}
        {currentWorkspace?.description && (
          <p className="text-sm text-muted-foreground">
            {currentWorkspace.description}
          </p>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-3">
          {stats.map((stat, index) => (
            <StatItem key={index} {...stat} />
          ))}
        </div>

        {/* Team Members */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-medium text-foreground">Equipe</h4>
            <span className="text-xs text-muted-foreground">{members.length} membros</span>
          </div>
          
          <div className="space-y-2">
            {members.map((member) => (
              <div
                key={member.id}
                className="flex items-center space-x-3 p-2 rounded-lg hover:bg-muted/50 transition-colors"
              >
                <Avatar className="w-8 h-8">
                  <AvatarImage src={member.avatar} alt={member.name} />
                  <AvatarFallback>
                    {member.name.split(' ').map(n => n[0]).join('')}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <p className="text-sm font-medium text-foreground">{member.name}</p>
                  <p className="text-xs text-muted-foreground">{member.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Stats */}
        <div className="pt-4 border-t border-border">
          <div className="flex items-center space-x-4 text-xs text-muted-foreground">
            <div className="flex items-center space-x-1">
              <Activity className="w-3 h-3" />
              <span>Ativo hoje</span>
            </div>
            <div className="flex items-center space-x-1">
              <TrendingUp className="w-3 h-3" />
              <span>Crescimento +15%</span>
            </div>
          </div>
        </div>
      </div>
    </WidgetWrapper>
  );
}