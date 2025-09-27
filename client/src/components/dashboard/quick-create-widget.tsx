import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FileText, Database, Trello, Plus } from "lucide-react";
import WidgetWrapper from "./widget-wrapper";
import NewItemModal from "@/components/modals/new-item-modal";

export default function QuickCreateWidget() {
  const [isNewItemModalOpen, setIsNewItemModalOpen] = useState(false);
  const [selectedItemType, setSelectedItemType] = useState<"page" | "database" | "board" | null>(null);

  const createOptions = [
    {
      type: "page" as const,
      label: "Nova Página",
      description: "Criar uma página com blocos",
      icon: FileText,
      color: "text-primary",
      bgColor: "bg-primary/10 hover:bg-primary/20"
    },
    {
      type: "board" as const,
      label: "Quadro Kanban",
      description: "Organizar tarefas em colunas",
      icon: Trello,
      color: "text-green-600",
      bgColor: "bg-green-100 hover:bg-green-200"
    },
    {
      type: "database" as const,
      label: "Base de Dados",
      description: "Estruturar informações",
      icon: Database,
      color: "text-accent",
      bgColor: "bg-accent/10 hover:bg-accent/20"
    }
  ];

  const handleCreateClick = (type: "page" | "database" | "board") => {
    setSelectedItemType(type);
    setIsNewItemModalOpen(true);
  };

  return (
    <>
      <WidgetWrapper title="Criação Rápida" size="medium">
        <div className="space-y-3">
          {createOptions.map((option) => {
            const Icon = option.icon;
            return (
              <Button
                key={option.type}
                variant="outline"
                className={`w-full h-auto p-4 justify-start space-x-4 transition-colors ${option.bgColor}`}
                onClick={() => handleCreateClick(option.type)}
                data-testid={`quick-create-${option.type}`}
              >
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${option.bgColor.replace('hover:', '')}`}>
                  <Icon className={`w-5 h-5 ${option.color}`} />
                </div>
                <div className="text-left flex-1">
                  <div className="font-medium text-foreground">{option.label}</div>
                  <div className="text-sm text-muted-foreground">{option.description}</div>
                </div>
                <Plus className="w-4 h-4 text-muted-foreground" />
              </Button>
            );
          })}
        </div>

        {/* Additional quick actions */}
        <div className="mt-6 pt-4 border-t border-border">
          <div className="text-xs text-muted-foreground mb-3 font-medium uppercase tracking-wide">
            Ações Rápidas
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" size="sm" className="text-xs">
              📝 Nota Rápida
            </Button>
            <Button variant="ghost" size="sm" className="text-xs">
              📋 Lista de Tarefas
            </Button>
            <Button variant="ghost" size="sm" className="text-xs">
              📊 Planilha
            </Button>
          </div>
        </div>
      </WidgetWrapper>

      <Dialog open={isNewItemModalOpen} onOpenChange={setIsNewItemModalOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>
              {selectedItemType ? 
                `Criar ${selectedItemType === "page" ? "Página" : selectedItemType === "database" ? "Base de Dados" : "Quadro"}` :
                "Criar Novo Item"
              }
            </DialogTitle>
          </DialogHeader>
          <NewItemModal
            onClose={() => setIsNewItemModalOpen(false)}
            defaultType={selectedItemType}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}