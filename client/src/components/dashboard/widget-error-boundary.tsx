import React from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface WidgetErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

interface WidgetErrorBoundaryProps {
  children: React.ReactNode;
  widgetName: string;
}

export class WidgetErrorBoundary extends React.Component<
  WidgetErrorBoundaryProps,
  WidgetErrorBoundaryState
> {
  constructor(props: WidgetErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): WidgetErrorBoundaryState {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error(`Error in ${this.props.widgetName} widget:`, error, errorInfo);
  }

  resetError = () => {
    this.setState({ hasError: false, error: undefined });
  };

  render() {
    if (this.state.hasError) {
      return (
        <Card className="border-destructive/20">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg font-semibold text-destructive">
              {this.props.widgetName}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="text-center py-6">
              <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-destructive/10 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-destructive" />
              </div>
              
              <h3 className="text-sm font-medium text-foreground mb-1">
                Widget falhou ao carregar
              </h3>
              <p className="text-xs text-muted-foreground mb-4">
                Ocorreu um erro ao renderizar este widget.
              </p>

              {process.env.NODE_ENV === "development" && this.state.error && (
                <details className="text-left bg-muted p-2 rounded text-xs mb-4">
                  <summary className="cursor-pointer font-medium mb-1">
                    Detalhes do erro
                  </summary>
                  <pre className="whitespace-pre-wrap text-destructive text-xs">
                    {this.state.error.toString()}
                  </pre>
                </details>
              )}

              <Button
                onClick={this.resetError}
                size="sm"
                variant="outline"
                className="h-8"
              >
                <RefreshCw className="w-3 h-3 mr-2" />
                Tentar novamente
              </Button>
            </div>
          </CardContent>
        </Card>
      );
    }

    return this.props.children;
  }
}

export default WidgetErrorBoundary;