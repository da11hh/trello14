import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, Plus, X, Trash2, Settings2 } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

interface CustomField {
  id: string;
  name: string;
  type: "text" | "number" | "date" | "checkbox" | "dropdown";
  options?: string[];
  boardId: string;
  createdAt: string;
  updatedAt: string;
}

interface CustomFieldValue {
  id: string;
  value: string;
  fieldId: string;
  field: CustomField;
}

interface CustomFieldsManagerProps {
  isOpen: boolean;
  onClose: () => void;
  cardId: string;
  boardId?: string;
}

export default function CustomFieldsManager({
  isOpen,
  onClose,
  cardId,
  boardId,
}: CustomFieldsManagerProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showCreateField, setShowCreateField] = useState(false);
  const [newFieldName, setNewFieldName] = useState("");
  const [newFieldType, setNewFieldType] = useState<CustomField["type"]>("text");
  const [newFieldOptions, setNewFieldOptions] = useState<string[]>([]);
  const [newOption, setNewOption] = useState("");

  // Fetch custom fields for the board
  const { data: boardFields = [] } = useQuery({
    queryKey: [`/api/boards/${boardId}/custom-fields`],
    queryFn: () => apiRequest("GET", `/api/boards/${boardId}/custom-fields`),
    enabled: !!boardId,
  });

  // Fetch custom field values for this card
  const { data: cardFieldValues = [] } = useQuery({
    queryKey: [`/api/cards/${cardId}/custom-fields`],
    queryFn: () => apiRequest("GET", `/api/cards/${cardId}/custom-fields`),
    enabled: !!cardId,
  });

  // Create custom field mutation
  const createFieldMutation = useMutation({
    mutationFn: async (fieldData: { name: string; type: string; options?: string[] }) => {
      return apiRequest("POST", `/api/boards/${boardId}/custom-fields`, fieldData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/boards/${boardId}/custom-fields`] });
      setNewFieldName("");
      setNewFieldType("text");
      setNewFieldOptions([]);
      setShowCreateField(false);
      toast({
        title: "Sucesso",
        description: "Campo personalizado criado com sucesso!",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Erro",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Update card custom field value mutation
  const updateValueMutation = useMutation({
    mutationFn: async (values: { fieldId: string; value: string }[]) => {
      return apiRequest("PUT", `/api/cards/${cardId}/custom-fields`, {
        customFieldValues: values,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/cards/${cardId}/custom-fields`] });
      toast({
        title: "Sucesso",
        description: "Valores dos campos atualizados!",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Erro",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleCreateField = () => {
    if (!newFieldName.trim()) {
      toast({
        title: "Erro",
        description: "Nome do campo é obrigatório",
        variant: "destructive",
      });
      return;
    }

    if (!boardId) {
      toast({
        title: "Erro",
        description: "ID do quadro não encontrado",
        variant: "destructive",
      });
      return;
    }

    createFieldMutation.mutate({
      name: newFieldName.trim(),
      type: newFieldType,
      options: newFieldType === "dropdown" ? newFieldOptions : undefined,
    });
  };

  const handleAddOption = () => {
    if (newOption.trim() && !newFieldOptions.includes(newOption.trim())) {
      setNewFieldOptions([...newFieldOptions, newOption.trim()]);
      setNewOption("");
    }
  };

  const handleRemoveOption = (option: string) => {
    setNewFieldOptions(newFieldOptions.filter(opt => opt !== option));
  };

  const handleUpdateFieldValue = (fieldId: string, value: string) => {
    // Get current values
    const currentValues = cardFieldValues.map((cfv: CustomFieldValue) => ({
      fieldId: cfv.fieldId,
      value: cfv.value,
    }));

    // Update or add the new value
    const existingIndex = currentValues.findIndex((cv: { fieldId: string; value: string }) => cv.fieldId === fieldId);
    if (existingIndex >= 0) {
      currentValues[existingIndex].value = value;
    } else {
      currentValues.push({ fieldId, value });
    }

    updateValueMutation.mutate(currentValues);
  };

  const getCurrentValue = (fieldId: string) => {
    const fieldValue = cardFieldValues.find((cfv: CustomFieldValue) => cfv.fieldId === fieldId);
    return fieldValue?.value || "";
  };

  const renderFieldInput = (field: CustomField) => {
    const currentValue = getCurrentValue(field.id);

    switch (field.type) {
      case "text":
        return (
          <Input
            placeholder="Digite o valor..."
            value={currentValue}
            onChange={(e) => handleUpdateFieldValue(field.id, e.target.value)}
          />
        );

      case "number":
        return (
          <Input
            type="number"
            placeholder="Digite o número..."
            value={currentValue}
            onChange={(e) => handleUpdateFieldValue(field.id, e.target.value)}
          />
        );

      case "checkbox":
        return (
          <div className="flex items-center space-x-2">
            <Checkbox
              checked={currentValue === "true"}
              onCheckedChange={(checked) => 
                handleUpdateFieldValue(field.id, checked ? "true" : "false")
              }
            />
            <span className="text-sm">Marcado</span>
          </div>
        );

      case "date":
        return (
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-full justify-start text-left font-normal",
                  !currentValue && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {currentValue ? format(new Date(currentValue), "PPP", { locale: ptBR }) : "Selecionar data"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={currentValue ? new Date(currentValue) : undefined}
                onSelect={(date) => 
                  handleUpdateFieldValue(field.id, date ? date.toISOString() : "")
                }
                initialFocus
              />
            </PopoverContent>
          </Popover>
        );

      case "dropdown":
        return (
          <Select value={currentValue} onValueChange={(value) => handleUpdateFieldValue(field.id, value)}>
            <SelectTrigger>
              <SelectValue placeholder="Selecione uma opção" />
            </SelectTrigger>
            <SelectContent>
              {field.options?.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );

      default:
        return null;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <Settings2 className="w-5 h-5 mr-2" />
            Campos Personalizados
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Existing Fields */}
          {boardFields.length > 0 && (
            <div className="space-y-3">
              <h4 className="text-sm font-medium">Campos disponíveis</h4>
              {boardFields.map((field: CustomField) => (
                <div key={field.id} className="space-y-2">
                  <Label className="text-sm font-medium flex items-center justify-between">
                    {field.name}
                    <Badge variant="secondary" className="text-xs">
                      {field.type}
                    </Badge>
                  </Label>
                  {renderFieldInput(field)}
                </div>
              ))}
            </div>
          )}

          <Separator />

          {/* Create New Field */}
          {showCreateField ? (
            <div className="space-y-3 p-3 border rounded-lg">
              <h4 className="text-sm font-medium">Criar novo campo</h4>
              
              <div className="space-y-2">
                <Label className="text-sm">Nome do campo</Label>
                <Input
                  placeholder="Ex: Prioridade, Status..."
                  value={newFieldName}
                  onChange={(e) => setNewFieldName(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label className="text-sm">Tipo</Label>
                <Select value={newFieldType} onValueChange={(value: CustomField["type"]) => setNewFieldType(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="text">Texto</SelectItem>
                    <SelectItem value="number">Número</SelectItem>
                    <SelectItem value="date">Data</SelectItem>
                    <SelectItem value="checkbox">Checkbox</SelectItem>
                    <SelectItem value="dropdown">Lista suspensa</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Dropdown options */}
              {newFieldType === "dropdown" && (
                <div className="space-y-2">
                  <Label className="text-sm">Opções</Label>
                  <div className="flex space-x-2">
                    <Input
                      placeholder="Digite uma opção..."
                      value={newOption}
                      onChange={(e) => setNewOption(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddOption();
                        }
                      }}
                    />
                    <Button size="sm" onClick={handleAddOption}>
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                  {newFieldOptions.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {newFieldOptions.map((option) => (
                        <Badge key={option} variant="secondary" className="flex items-center gap-1">
                          {option}
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-4 w-4 p-0"
                            onClick={() => handleRemoveOption(option)}
                          >
                            <X className="w-3 h-3" />
                          </Button>
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowCreateField(false)}
                >
                  Cancelar
                </Button>
                <Button
                  size="sm"
                  onClick={handleCreateField}
                  disabled={createFieldMutation.isPending}
                >
                  {createFieldMutation.isPending ? "Criando..." : "Criar"}
                </Button>
              </div>
            </div>
          ) : (
            <Button
              variant="outline"
              className="w-full"
              onClick={() => setShowCreateField(true)}
            >
              <Plus className="w-4 h-4 mr-2" />
              Adicionar campo personalizado
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}