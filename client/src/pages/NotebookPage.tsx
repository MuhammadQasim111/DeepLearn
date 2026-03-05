import { useRoute } from "wouter";
import { AppLayout } from "@/components/layout/AppLayout";
import { SourceManager } from "@/components/notebook/SourceManager";
import { ChatInterface } from "@/components/notebook/ChatInterface";
import { NotesManager } from "@/components/notebook/NotesManager";
import { useNotebook } from "@/hooks/use-notebooks";
import { BookMarked, Loader2, PanelLeftClose, PanelRightClose } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export default function NotebookPage() {
  const [, params] = useRoute("/notebook/:id");
  const notebookId = params?.id ? parseInt(params.id) : 0;
  
  const { data: notebook, isLoading } = useNotebook(notebookId);

  // Desktop layout toggles
  const [showLeft, setShowLeft] = useState(true);
  const [showRight, setShowRight] = useState(true);

  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex-1 flex items-center justify-center h-full">
          <Loader2 className="w-8 h-8 animate-spin text-primary/50" />
        </div>
      </AppLayout>
    );
  }

  if (!notebook) {
    return (
      <AppLayout>
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="text-center space-y-4">
            <h2 className="text-2xl font-bold">Notebook not found</h2>
            <p className="text-muted-foreground">It may have been deleted or you don't have access.</p>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="flex-1 flex flex-col h-[calc(100vh-4rem)] p-2 sm:p-4 md:p-6 overflow-hidden bg-secondary/10">
        <div className="flex items-center justify-between mb-4 px-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shadow-md shadow-primary/20">
              <BookMarked className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">{notebook.name}</h1>
              <p className="text-xs text-muted-foreground font-medium hidden sm:block">Deep Learning Workspace</p>
            </div>
          </div>
          
          <div className="hidden lg:flex items-center gap-2 bg-card border border-border p-1 rounded-xl shadow-sm">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowLeft(!showLeft)}
              className={`h-8 px-3 rounded-lg ${!showLeft ? 'text-muted-foreground' : 'bg-secondary text-foreground'}`}
            >
              <PanelLeftClose className={`w-4 h-4 mr-2 ${showLeft ? '' : 'rotate-180'}`} />
              Sources
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowRight(!showRight)}
              className={`h-8 px-3 rounded-lg ${!showRight ? 'text-muted-foreground' : 'bg-secondary text-foreground'}`}
            >
              Notes
              <PanelRightClose className={`w-4 h-4 ml-2 ${showRight ? '' : 'rotate-180'}`} />
            </Button>
          </div>
        </div>

        {/* 3-Pane Layout for Desktop, Stacks on Mobile */}
        <div className="flex-1 flex flex-col lg:flex-row gap-4 lg:gap-6 min-h-0 overflow-y-auto lg:overflow-hidden pb-4 lg:pb-0 px-2">
          
          {/* Left Sidebar: Sources */}
          <div className={`w-full lg:w-[280px] xl:w-[320px] flex-shrink-0 lg:h-full transition-all duration-300 ${!showLeft ? 'hidden' : 'block'}`}>
            <div className="h-[400px] lg:h-full">
              <SourceManager notebookId={notebookId} />
            </div>
          </div>

          {/* Middle: Chat Interface */}
          <div className="flex-1 min-w-0 h-[600px] lg:h-full transition-all duration-300">
            <ChatInterface notebookId={notebookId} />
          </div>

          {/* Right Sidebar: Notes */}
          <div className={`w-full lg:w-[300px] xl:w-[360px] flex-shrink-0 lg:h-full transition-all duration-300 ${!showRight ? 'hidden' : 'block'}`}>
            <div className="h-[500px] lg:h-full">
              <NotesManager notebookId={notebookId} />
            </div>
          </div>

        </div>
      </div>
    </AppLayout>
  );
}
