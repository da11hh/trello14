import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Draggable } from "@hello-pangea/dnd";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Calendar,
  MessageSquare,
  Paperclip,
  Edit3,
  Save,
  X,
  Users,
  Tag,
  Move,
  Copy,
  Archive,
  Trash2,
  CheckSquare,
  MapPin,
  Settings,
  Link as LinkIcon,
  Share2,
} from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { cards } from "@shared/schema";

type BoardCard = typeof cards.$inferSelect;

// Import the new components
import CardContextMenu from "./card-context-menu";
import LabelEditor from "./label-editor";
import MemberSelector from "./member-selector";
import DatePicker from "./date-picker";
import ChecklistManager from "./checklist-manager";
import AttachmentManager from "./attachment-manager";
import CardCommentsSection from "./card-comments-section";
import CustomFieldsManager from "./custom-fields-manager";

interface Label {
  id: string;
  name: string;
  color: string;
}

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  profileImageUrl?: string;
}

interface KanbanCardProps {
  card: BoardCard;
  index: number;
  boardId?: string;
  onUpdate: (id: string, data: Partial<BoardCard>) => void;
  onDelete?: (id: string) => void;
  onCopy?: (id: string) => void;
  onArchive?: (id: string) => void;
  onLabelFilter?: (labelId: string) => void;
}


export default function KanbanCardEnhanced({ 
  card, 
  index, 
  boardId,
  onUpdate,
  onDelete,
  onCopy,
  onArchive,
  onLabelFilter,
}: KanbanCardProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isLabelEditorOpen, setIsLabelEditorOpen] = useState(false);
  const [isMemberSelectorOpen, setIsMemberSelectorOpen] = useState(false);
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [isAttachmentModalOpen, setIsAttachmentModalOpen] = useState(false);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [isCustomFieldsModalOpen, setIsCustomFieldsModalOpen] = useState(false);
  const [isMoveCardModalOpen, setIsMoveCardModalOpen] = useState(false);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [isEditingDescription, setIsEditingDescription] = useState(false);
  const [editTitle, setEditTitle] = useState(card.title);
  const [editDescription, setEditDescription] = useState(card.description || "");

  const handleCardClick = () => {
    setIsDetailModalOpen(true);
  };

  // Use existing labels from card data (remove unnecessary query)
  const labels = (card.labels as Label[]) || [];

  // Get all board labels for label editor
  const { data: boardLabels = [] } = useQuery({
    queryKey: [`/api/boards/${boardId}/labels`],
    queryFn: () => apiRequest("GET", `/api/boards/${boardId}/labels`),
    enabled: !!boardId,
    retry: false,
  });

  const assignedMembers: string[] = Array.isArray(card.assigneeId) ? card.assigneeId : (card.assigneeId ? [card.assigneeId] : []);

  // Trello-like color mapping - solid colors for badges
  const getTrelloLabelColor = (color: string) => {
    const trelloColors = {
      green: "bg-green-500 hover:bg-green-600",
      yellow: "bg-yellow-400 hover:bg-yellow-500",
      orange: "bg-orange-500 hover:bg-orange-600", 
      red: "bg-red-500 hover:bg-red-600",
      purple: "bg-purple-500 hover:bg-purple-600",
      blue: "bg-blue-500 hover:bg-blue-600",
      sky: "bg-sky-500 hover:bg-sky-600",
      lime: "bg-lime-500 hover:bg-lime-600",
      pink: "bg-pink-500 hover:bg-pink-600",
      black: "bg-gray-800 hover:bg-gray-900",
    };
    return trelloColors[color as keyof typeof trelloColors] || trelloColors.blue;
  };

  const handleLabelClick = (e: React.MouseEvent, labelId: string) => {
    e.stopPropagation(); // Prevent card click
    onLabelFilter?.(labelId);
  };

  // Fetch board members for user display
  const { data: boardMembers = [] } = useQuery({
    queryKey: [`/api/boards/${boardId}/members`],
    queryFn: () => apiRequest("GET", `/api/boards/${boardId}/members`),
    enabled: !!boardId,
    retry: false,
  });

  // Fetch checklist progress for this card
  const { data: checklistProgress } = useQuery({
    queryKey: [`/api/cards/${card.id}/checklists-progress`],
    queryFn: async () => {
      const checklists = await apiRequest("GET", `/api/cards/${card.id}/checklists`);
      const totalCompleted = checklists.reduce((sum: number, checklist: any) => sum + checklist.progress.completed, 0);
      const totalItems = checklists.reduce((sum: number, checklist: any) => sum + checklist.progress.total, 0);
      return { completed: totalCompleted, total: totalItems };
    },
    enabled: !!card.id,
    retry: false,
  });

  // Fetch attachments count for this card
  const { data: attachments = [] } = useQuery({
    queryKey: [`/api/cards/${card.id}/attachments`],
    queryFn: () => apiRequest("GET", `/api/cards/${card.id}/attachments`),
    enabled: !!card.id,
    retry: false,
  });

  // Fetch comments count for this card
  const { data: comments = [] } = useQuery({
    queryKey: [`/api/cards/${card.id}/comments`],
    queryFn: () => apiRequest("GET", `/api/cards/${card.id}/comments`),
    enabled: !!card.id,
    retry: false,
  });

  // Fetch custom fields for this card
  const { data: customFields = [] } = useQuery({
    queryKey: [`/api/cards/${card.id}/custom-fields`],
    queryFn: () => apiRequest("GET", `/api/cards/${card.id}/custom-fields`),
    enabled: !!card.id,
    retry: false,
  });

  const getUserById = (id: string) => {
    const member = boardMembers.find((m: any) => m.userId === id || m.user?.id === id);
    if (member) {
      return member.user || member;
    }
    // Fallback for unknown users
    return {
      id: id,
      email: `user-${id}@example.com`,
      firstName: "Usuário",
      lastName: id.slice(-4),
      profileImageUrl: `https://api.dicebear.com/7.x/avataaars/svg?seed=${id}`
    };
  };

  const getUserInitials = (user: User) => {
    return `${user.firstName[0]}${user.lastName[0]}`.toUpperCase();
  };

  const getAvatarUrl = (user: User) => {
    return user.profileImageUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.id}`;
  };

  const isOverdue = card.dueDate && new Date(card.dueDate) < new Date();

  // Handler functions for context menu
  const handleOpenCard = () => {
    setIsDetailModalOpen(true);
  };

  const handleEditLabels = () => {
    setIsLabelEditorOpen(true);
  };

  const handleChangeMembers = () => {
    setIsMemberSelectorOpen(true);
  };

  const handleChangeCover = () => {
    // TODO: Implement cover selector
    console.log("Change cover not implemented yet");
  };

  const handleEditDates = () => {
    setIsDatePickerOpen(true);
  };

  const handleMoveCard = () => {
    setIsMoveCardModalOpen(true);
  };

  const handleCopyCard = () => {
    onCopy?.(card.id);
  };

  const handleCopyLink = () => {
    const url = `${window.location.origin}/board/${boardId}?card=${card.id}`;
    navigator.clipboard.writeText(url).then(() => {
      toast({
        title: "Link copiado!",
        description: "O link do cartão foi copiado para a área de transferência.",
      });
    }).catch(() => {
      toast({
        title: "Erro ao copiar link",
        description: "Não foi possível copiar o link.",
        variant: "destructive",
      });
    });
  };

  const handleExportCard = () => {
    const cardData = {
      title: card.title,
      description: card.description,
      dueDate: card.dueDate,
      labels: labels,
      assignedMembers: assignedMembers,
      createdAt: card.createdAt,
      updatedAt: card.updatedAt,
    };
    
    const dataStr = JSON.stringify(cardData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `card-${card.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    
    toast({
      title: "Cartão exportado!",
      description: "Os dados do cartão foram exportados para um arquivo JSON.",
    });
  };

  const handleMirror = () => {
    // TODO: Implement mirror functionality
    console.log("Mirror not implemented yet");
  };

  const handleScheduleFocus = () => {
    // TODO: Implement schedule focus
    console.log("Schedule focus not implemented yet");
  };

  const handleArchiveCard = () => {
    onArchive?.(card.id);
  };

  const handleDeleteCard = () => {
    onDelete?.(card.id);
  };

  const handleUpdateLabels = (newLabels: Label[]) => {
    onUpdate(card.id, { labels: newLabels });
  };

  const handleUpdateMembers = (memberIds: string[]) => {
    onUpdate(card.id, { assigneeId: memberIds[0] || null });
  };

  // Date update mutation
  const updateDateMutation = useMutation({
    mutationFn: async (date: Date | null) => {
      const serializedDate = date ? date.toISOString() : null;
      return await apiRequest("PATCH", `/api/cards/${card.id}`, { dueDate: serializedDate });
    },
    onSuccess: (data, date) => {
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: [`/api/cards/${card.id}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/boards/${boardId}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/boards/${boardId}/cards`] });
      
      setIsDatePickerOpen(false);
      toast({
        title: "Sucesso",
        description: date ? "Data de vencimento atualizada!" : "Data de vencimento removida!",
      });
    },
    onError: (error: Error) => {
      console.error("Date update error:", error);
      toast({
        title: "Erro",
        description: "Não foi possível atualizar a data. Tente novamente.",
        variant: "destructive",
      });
    },
  });

  const handleUpdateDate = (date: Date | null) => {
    updateDateMutation.mutate(date);
  };

  // Location update mutation
  const updateLocationMutation = useMutation({
    mutationFn: async (location: string | null) => {
      return await apiRequest("PATCH", `/api/cards/${card.id}`, { location });
    },
    onSuccess: (data, location) => {
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: [`/api/cards/${card.id}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/boards/${boardId}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/boards/${boardId}/cards`] });
      
      setIsLocationModalOpen(false);
      toast({
        title: "Sucesso",
        description: location ? "Local atualizado com sucesso!" : "Local removido com sucesso!",
      });
    },
    onError: (error: Error) => {
      console.error("Location update error:", error);
      toast({
        title: "Erro",
        description: "Não foi possível atualizar o local. Tente novamente.",
        variant: "destructive",
      });
    },
  });

  const handleKeyPress = (e: React.KeyboardEvent, saveFunction: () => void) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      saveFunction();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setIsEditingTitle(false);
      setIsEditingDescription(false);
      setEditTitle(card.title);
      setEditDescription(card.description || "");
    }
  };

  const handleSaveTitle = () => {
    if (editTitle.trim() !== card.title) {
      onUpdate(card.id, { title: editTitle.trim() });
    }
    setIsEditingTitle(false);
  };

  const handleSaveDescription = () => {
    if (editDescription !== (card.description || "")) {
      onUpdate(card.id, { description: editDescription });
    }
    setIsEditingDescription(false);
  };


  return (
    <>
      <Draggable draggableId={card.id} index={index}>
        {(provided, snapshot) => (
          <Card
            ref={provided.innerRef}
            {...provided.draggableProps}
            {...provided.dragHandleProps}
            className={cn(
              "cursor-pointer transition-all duration-200 hover:shadow-md group",
              snapshot.isDragging && "rotate-2 shadow-lg"
            )}
            onClick={handleCardClick}
            data-testid={`kanban-card-${card.id}`}
          >
            <CardContent className="p-3">
              {/* Trello-like Labels */}
              {labels.length > 0 && (
                <div className="flex flex-wrap gap-1 mb-2">
                  {labels.map((label: Label, index: number) => (
                    <div
                      key={label.id || index}
                      className={cn(
                        "h-2 rounded-sm cursor-pointer transition-all duration-150 min-w-8",
                        "hover:h-5 hover:min-w-16 group/label relative",
                        getTrelloLabelColor(label.color),
                        "text-white text-xs font-medium"
                      )}
                      onClick={(e) => handleLabelClick(e, label.id)}
                      title={label.name}
                    >
                      {/* Show label name on hover or when expanded */}
                      <span className="absolute inset-0 flex items-center justify-center opacity-0 group-hover/label:opacity-100 px-1.5 text-xs font-medium truncate transition-opacity duration-150">
                        {label.name}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Card Title */}
              <h4 className="text-sm font-medium text-foreground mb-2 line-clamp-3">
                {card.title}
              </h4>

              {/* Card Description Preview */}
              {card.description && (
                <p className="text-xs text-muted-foreground mb-3 line-clamp-2">
                  {card.description}
                </p>
              )}

              {/* Card Footer */}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  {/* Due Date */}
                  {card.dueDate && (
                    <div className={cn(
                      "flex items-center space-x-1 text-xs px-2 py-1 rounded",
                      isOverdue
                        ? "bg-destructive/10 text-destructive"
                        : "bg-muted text-muted-foreground"
                    )}>
                      <Calendar className="w-3 h-3" />
                      <span>{format(new Date(card.dueDate), "MMM d", { locale: ptBR })}</span>
                    </div>
                  )}

                  {/* Comment indicator - only show if there are comments */}
                  {comments.length > 0 && (
                    <div className="flex items-center space-x-1 text-xs text-muted-foreground">
                      <MessageSquare className="w-3 h-3" />
                      <span>{comments.length}</span>
                    </div>
                  )}

                  {/* Attachment indicator - only show if there are attachments */}
                  {attachments.length > 0 && (
                    <div className="flex items-center space-x-1 text-xs text-muted-foreground">
                      <Paperclip className="w-3 h-3" />
                      <span>{attachments.length}</span>
                    </div>
                  )}

                  {/* Checklist indicator */}
                  {checklistProgress && checklistProgress.total > 0 && (
                    <div className={cn(
                      "flex items-center space-x-1 text-xs px-2 py-1 rounded",
                      checklistProgress.completed === checklistProgress.total
                        ? "bg-green-100 text-green-700"
                        : "bg-muted text-muted-foreground"
                    )}>
                      <CheckSquare className="w-3 h-3" />
                      <span>{checklistProgress.completed}/{checklistProgress.total}</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center space-x-1">
                  {/* Assigned Users */}
                  {assignedMembers.length > 0 && (
                    <div className="flex -space-x-1">
                      {assignedMembers.slice(0, 3).map((userId: string, index: number) => {
                        const user = getUserById(userId);
                        if (!user) return null;
                        return (
                          <Avatar key={userId} className="w-6 h-6 border-2 border-background">
                            <AvatarImage src={getAvatarUrl(user)} />
                            <AvatarFallback className="text-xs">
                              {getUserInitials(user)}
                            </AvatarFallback>
                          </Avatar>
                        );
                      })}
                      {assignedMembers.length > 3 && (
                        <div className="w-6 h-6 rounded-full border-2 border-background bg-muted flex items-center justify-center">
                          <span className="text-xs text-muted-foreground">
                            +{assignedMembers.length - 3}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Card Context Menu */}
                  <CardContextMenu
                    card={card}
                    onOpenCard={handleOpenCard}
                    onEditLabels={handleEditLabels}
                    onChangeMembers={handleChangeMembers}
                    onChangeCover={handleChangeCover}
                    onEditDates={handleEditDates}
                    onMoveCard={handleMoveCard}
                    onCopyCard={handleCopyCard}
                    onCopyLink={handleCopyLink}
                    onMirror={handleMirror}
                    onScheduleFocus={handleScheduleFocus}
                    onArchiveCard={handleArchiveCard}
                    onDeleteCard={handleDeleteCard}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </Draggable>

      {/* Card Detail Modal */}
      <Dialog open={isDetailModalOpen} onOpenChange={setIsDetailModalOpen}>
        <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              {isEditingTitle ? (
                <div className="flex items-center space-x-2 flex-1">
                  <Input
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    onKeyDown={(e) => handleKeyPress(e, handleSaveTitle)}
                    className="text-lg font-semibold"
                    autoFocus
                  />
                  <Button size="sm" onClick={handleSaveTitle}>
                    <Save className="w-4 h-4" />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setIsEditingTitle(false)}>
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              ) : (
                <div
                  className="text-lg font-semibold cursor-pointer hover:bg-muted px-2 py-1 rounded flex items-center space-x-2 flex-1"
                  onClick={() => setIsEditingTitle(true)}
                >
                  <Edit3 className="w-4 h-4 opacity-50" />
                  <span>{card.title}</span>
                </div>
              )}
            </DialogTitle>
          </DialogHeader>
          
          <div className="grid grid-cols-3 gap-6">
            {/* Main Content */}
            <div className="col-span-2 space-y-6">
              {/* Labels */}
              {labels.length > 0 && (
                <div>
                  <h4 className="text-sm font-medium mb-2">Etiquetas</h4>
                  <div className="flex flex-wrap gap-1">
                    {labels.map((label: Label, index: number) => (
                      <Badge
                        key={label.id || index}
                        variant="secondary"
                        className={getTrelloLabelColor(label.color)}
                      >
                        {label.name}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Description */}
              <div>
                <h4 className="text-sm font-medium mb-2">Descrição</h4>
                {isEditingDescription ? (
                  <div className="space-y-2">
                    <Textarea
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      onKeyDown={(e) => handleKeyPress(e, handleSaveDescription)}
                      placeholder="Adicione uma descrição mais detalhada..."
                      className="min-h-32"
                      autoFocus
                    />
                    <div className="flex space-x-2">
                      <Button size="sm" onClick={handleSaveDescription}>
                        Salvar
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setIsEditingDescription(false)}>
                        Cancelar
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div
                    className="min-h-20 p-3 bg-muted rounded-lg cursor-pointer hover:bg-muted/80 transition-colors"
                    onClick={() => setIsEditingDescription(true)}
                  >
                    {card.description ? (
                      <p className="text-sm leading-relaxed whitespace-pre-wrap">
                        {card.description}
                      </p>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Adicione uma descrição mais detalhada...
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Checklists */}
              <div>
                <ChecklistManager cardId={card.id} boardId={boardId} />
              </div>
              
              <Separator />

              {/* Activity & Comments */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-sm font-medium">Comentários e atividade</h4>
                  {comments.length > 0 && (
                    <Badge variant="secondary" className="text-xs">
                      {comments.length} comentário{comments.length !== 1 ? 's' : ''}
                    </Badge>
                  )}
                </div>
                <CardCommentsSection cardId={card.id} boardId={boardId} />
              </div>
            </div>

            {/* Sidebar Actions */}
            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-medium mb-2">Adicionar ao cartão</h4>
                <div className="space-y-2">
                  <Button variant="outline" size="sm" className="w-full justify-between" onClick={handleChangeMembers}>
                    <div className="flex items-center">
                      <Users className="w-4 h-4 mr-2" />
                      Membros
                    </div>
                    {assignedMembers.length > 0 && (
                      <Badge variant="secondary" className="ml-2 text-xs">
                        {assignedMembers.length}
                      </Badge>
                    )}
                  </Button>
                  <Button variant="outline" size="sm" className="w-full justify-between" onClick={handleEditLabels}>
                    <div className="flex items-center">
                      <Tag className="w-4 h-4 mr-2" />
                      Etiquetas
                    </div>
                    {labels.length > 0 && (
                      <Badge variant="secondary" className="ml-2 text-xs">
                        {labels.length}
                      </Badge>
                    )}
                  </Button>
                  <Button variant="outline" size="sm" className="w-full justify-between" onClick={handleEditDates}>
                    <div className="flex items-center">
                      <Calendar className="w-4 h-4 mr-2" />
                      Datas
                    </div>
                    {card.dueDate && (
                      <Badge variant={isOverdue ? "destructive" : "secondary"} className="ml-2 text-xs">
                        {format(new Date(card.dueDate), "MMM d", { locale: ptBR })}
                      </Badge>
                    )}
                  </Button>
                  <Button variant="outline" size="sm" className="w-full justify-between" onClick={() => {/* Scroll to checklists section */}}>
                    <div className="flex items-center">
                      <CheckSquare className="w-4 h-4 mr-2" />
                      Checklist
                    </div>
                    {checklistProgress && checklistProgress.total > 0 && (
                      <Badge 
                        variant={checklistProgress.completed === checklistProgress.total ? "default" : "secondary"} 
                        className="ml-2 text-xs"
                      >
                        {checklistProgress.completed}/{checklistProgress.total}
                      </Badge>
                    )}
                  </Button>
                  <Button variant="outline" size="sm" className="w-full justify-between" onClick={() => setIsAttachmentModalOpen(true)}>
                    <div className="flex items-center">
                      <Paperclip className="w-4 h-4 mr-2" />
                      Anexo
                    </div>
                    {attachments.length > 0 && (
                      <Badge variant="secondary" className="ml-2 text-xs">
                        {attachments.length}
                      </Badge>
                    )}
                  </Button>
                  <Button variant="outline" size="sm" className="w-full justify-start" onClick={() => setIsLocationModalOpen(true)}>
                    <MapPin className="w-4 h-4 mr-2" />
                    Local
                  </Button>
                  <Button variant="outline" size="sm" className="w-full justify-between" onClick={() => setIsCustomFieldsModalOpen(true)}>
                    <div className="flex items-center">
                      <Settings className="w-4 h-4 mr-2" />
                      Campos Personalizados
                    </div>
                    {customFields.length > 0 && (
                      <Badge variant="secondary" className="ml-2 text-xs">
                        {customFields.length}
                      </Badge>
                    )}
                  </Button>
                </div>
              </div>

              {/* Due Date Display */}
              {card.dueDate && (
                <div>
                  <h4 className="text-sm font-medium mb-2">Data de vencimento</h4>
                  <div className={cn(
                    "flex items-center space-x-2 text-sm px-3 py-2 rounded-lg cursor-pointer hover:bg-muted/80",
                    isOverdue
                      ? "bg-destructive/10 text-destructive"
                      : "bg-muted"
                  )} onClick={handleEditDates}>
                    <Calendar className="w-4 h-4" />
                    <span>{format(new Date(card.dueDate), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}</span>
                    {isOverdue && <span className="font-medium">(Vencido)</span>}
                  </div>
                </div>
              )}

              {/* Assigned Members Display */}
              {assignedMembers.length > 0 && (
                <div>
                  <h4 className="text-sm font-medium mb-2">Membros</h4>
                  <div className="space-y-2">
                    {assignedMembers.map((userId: string) => {
                      const user = getUserById(userId);
                      if (!user) return null;
                      return (
                        <div key={userId} className="flex items-center space-x-2 p-2 bg-muted rounded-lg">
                          <Avatar className="w-6 h-6">
                            <AvatarImage src={getAvatarUrl(user)} />
                            <AvatarFallback className="text-xs">
                              {getUserInitials(user)}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-sm">{user.firstName} {user.lastName}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <Separator />

              <div>
                <h4 className="text-sm font-medium mb-2">Ações</h4>
                <div className="space-y-2">
                  <Button variant="outline" size="sm" className="w-full justify-start" onClick={handleMoveCard}>
                    <Move className="w-4 h-4 mr-2" />
                    Mover
                  </Button>
                  <Button variant="outline" size="sm" className="w-full justify-start" onClick={handleCopyCard}>
                    <Copy className="w-4 h-4 mr-2" />
                    Copiar
                  </Button>
                  <Button variant="outline" size="sm" className="w-full justify-start" onClick={handleCopyLink}>
                    <LinkIcon className="w-4 h-4 mr-2" />
                    Copiar link
                  </Button>
                  <Button variant="outline" size="sm" className="w-full justify-start" onClick={handleExportCard}>
                    <Share2 className="w-4 h-4 mr-2" />
                    Exportar
                  </Button>
                  <Button variant="outline" size="sm" className="w-full justify-start" onClick={handleArchiveCard}>
                    <Archive className="w-4 h-4 mr-2" />
                    Arquivar
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full justify-start text-destructive hover:text-destructive" 
                    onClick={handleDeleteCard}
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Excluir
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modals for editing */}
      <LabelEditor
        isOpen={isLabelEditorOpen}
        onClose={() => setIsLabelEditorOpen(false)}
        boardId={boardId || ""}
        cardId={card.id}
        onLabelToggle={(labelId, isAssigned) => {
          // Implementar lógica de toggle de label
          console.log("Toggle label:", labelId, isAssigned);
        }}
      />

      <MemberSelector
        isOpen={isMemberSelectorOpen}
        onClose={() => setIsMemberSelectorOpen(false)}
        currentMembers={assignedMembers}
        onUpdateMembers={handleUpdateMembers}
        boardId={boardId}
      />

      <DatePicker
        isOpen={isDatePickerOpen}
        onClose={() => setIsDatePickerOpen(false)}
        currentDate={card.dueDate ? new Date(card.dueDate) : undefined}
        onUpdateDate={handleUpdateDate}
      />

      {isAttachmentModalOpen && (
        <Dialog open={isAttachmentModalOpen} onOpenChange={setIsAttachmentModalOpen}>
          <DialogContent className="max-w-4xl max-h-[80vh]">
            <DialogHeader>
              <DialogTitle className="flex items-center">
                <Paperclip className="w-5 h-5 mr-2" />
                Anexos
              </DialogTitle>
            </DialogHeader>
            <AttachmentManager
              cardId={card.id}
              onClose={() => setIsAttachmentModalOpen(false)}
            />
          </DialogContent>
        </Dialog>
      )}

      {/* Location Modal */}
      {isLocationModalOpen && (
        <Dialog open={isLocationModalOpen} onOpenChange={setIsLocationModalOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center">
                <MapPin className="w-5 h-5 mr-2" />
                Local do cartão
              </DialogTitle>
            </DialogHeader>
            <LocationModalContent 
              currentLocation={card.location || ""}
              onSave={(location: string | null) => {
                updateLocationMutation.mutate(location);
              }}
              onCancel={() => setIsLocationModalOpen(false)}
              isUpdating={updateLocationMutation.isPending}
            />
          </DialogContent>
        </Dialog>
      )}

      <CustomFieldsManager
        isOpen={isCustomFieldsModalOpen}
        onClose={() => setIsCustomFieldsModalOpen(false)}
        cardId={card.id}
        boardId={boardId}
      />

      {/* Move Card Modal */}
      <Dialog open={isMoveCardModalOpen} onOpenChange={setIsMoveCardModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Mover cartão</DialogTitle>
          </DialogHeader>
          
          <MoveCardContent 
            cardId={card.id}
            currentListId={card.listId}
            boardId={boardId}
            onSuccess={() => {
              setIsMoveCardModalOpen(false);
              toast({
                title: "Sucesso",
                description: "Cartão movido com sucesso!",
              });
            }}
            onError={(error: string) => {
              toast({
                title: "Erro",
                description: error,
                variant: "destructive",
              });
            }}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}

// Move Card Content Component
function MoveCardContent({ 
  cardId, 
  currentListId, 
  boardId, 
  onSuccess, 
  onError 
}: {
  cardId: string;
  currentListId: string;
  boardId?: string;
  onSuccess: () => void;
  onError: (error: string) => void;
}) {
  const [selectedListId, setSelectedListId] = useState("");
  const queryClient = useQueryClient();
  const { data: lists = [] } = useQuery({
    queryKey: [`/api/boards/${boardId}/lists`],
    queryFn: () => apiRequest("GET", `/api/boards/${boardId}/lists`),
    enabled: !!boardId,
  });

  const moveCardMutation = useMutation({
    mutationFn: async (listId: string) => {
      return apiRequest("PUT", `/api/cards/${cardId}/move`, {
        listId,
        position: 0, // Move to top of new list
      });
    },
    onSuccess: () => {
      // Invalidate multiple queries to refresh the board state
      queryClient.invalidateQueries({ queryKey: [`/api/boards/${boardId}/lists`] });
      queryClient.invalidateQueries({ queryKey: [`/api/boards/${boardId}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/boards/${boardId}/cards`] });
      queryClient.invalidateQueries({ queryKey: [`/api/cards/${cardId}`] });
      onSuccess();
    },
    onError: (error: Error) => {
      console.error("Move card error:", error);
      onError(error.message || "Erro ao mover cartão");
    },
  });

  const handleMove = () => {
    if (!selectedListId) {
      onError("Selecione uma lista de destino");
      return;
    }

    if (selectedListId === currentListId) {
      onError("O cartão já está nesta lista");
      return;
    }

    moveCardMutation.mutate(selectedListId);
  };

  // Filter out current list and show available lists
  const availableLists = lists.filter((list: any) => list.id !== currentListId);

  if (!boardId) {
    return (
      <div className="p-4 text-center text-muted-foreground">
        ID do quadro não encontrado
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="list-select">Selecione a lista de destino:</Label>
        <Select value={selectedListId} onValueChange={setSelectedListId}>
          <SelectTrigger id="list-select">
            <SelectValue placeholder="Escolha uma lista" />
          </SelectTrigger>
          <SelectContent>
            {availableLists.map((list: any) => (
              <SelectItem key={list.id} value={list.id}>
                {list.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex justify-end space-x-2">
        <Button 
          variant="outline" 
          onClick={() => setSelectedListId("")}
        >
          Cancelar
        </Button>
        <Button 
          onClick={handleMove}
          disabled={!selectedListId || moveCardMutation.isPending}
        >
          {moveCardMutation.isPending ? "Movendo..." : "Mover cartão"}
        </Button>
      </div>
    </div>
  );
}

// Location Modal Content Component
function LocationModalContent({
  currentLocation,
  onSave,
  onCancel,
  isUpdating
}: {
  currentLocation: string;
  onSave: (location: string | null) => void;
  onCancel: () => void;
  isUpdating?: boolean;
}) {
  const [location, setLocation] = useState(currentLocation);

  const handleSave = () => {
    const trimmedLocation = location.trim();
    onSave(trimmedLocation || null);
  };

  const handleRemove = () => {
    onSave(null);
  };

  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="location-input">Endereço ou descrição do local:</Label>
        <Input
          id="location-input"
          placeholder="Ex: Sala de reuniões A, São Paulo - SP"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              handleSave();
            } else if (e.key === 'Escape') {
              onCancel();
            }
          }}
        />
      </div>
      <div className="flex justify-between">
        <Button 
          variant="outline"
          onClick={handleRemove}
          disabled={!currentLocation || isUpdating}
        >
          Remover local
        </Button>
        <div className="flex space-x-2">
          <Button 
            variant="outline" 
            onClick={onCancel}
            disabled={isUpdating}
          >
            Cancelar
          </Button>
          <Button 
            onClick={handleSave}
            disabled={isUpdating}
          >
            {isUpdating ? "Salvando..." : "Salvar"}
          </Button>
        </div>
      </div>
    </div>
  );
}