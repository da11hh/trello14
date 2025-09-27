import React from "react";
import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import AppShell from "@/components/layout/app-shell";
import Dashboard from "@/pages/dashboard";
import PageEditor from "@/pages/page-editor";
import Board from "@/pages/board";
import Database from "@/pages/database";
import NotFound from "@/pages/not-found";

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AppShell>
          <Switch>
            <Route path="/" component={Dashboard} />
            <Route path="/page/:id" component={PageEditor} />
            <Route path="/board/:id" component={Board} />
            <Route path="/database/:id" component={Database} />
            <Route component={NotFound} />
          </Switch>
        </AppShell>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
