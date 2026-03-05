import { useState } from "react";
import { useDocuments, useCreateDocument, useDeleteDocument } from "@/hooks/use-documents";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { FileText, Plus, Trash2, Globe, Loader2, Database } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";

export function SourceManager({ notebookId }: { notebookId: number }) {
  const { data: documents = [], isLoading } = useDocuments(notebookId);
  const createDoc = useCreateDocument(notebookId);
  const deleteDoc = useDeleteDocument(notebookId);
  
  const [isOpen, setIsOpen] = useState(false);
  const [type, setType] = useState<"text" | "web">("text");
  const [name, setName] = useState("");
  const [content, setContent] = useState("");

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !content.trim()) return;
    
    await createDoc.mutateAsync({ name, type, content });
    setIsOpen(false);
    setName("");
    setContent("");
    setType("text");
  };

  return (
    <div className="flex flex-col h-full bg-card border border-border/60 rounded-2xl shadow-sm overflow-hidden">
      <div className="flex items-center justify-between p-4 border-b border-border/50">
        <h2 className="font-display font-semibold text-foreground flex items-center gap-2">
          <Database className="w-4 h-4 text-muted-foreground" /> Knowledge Base
        </h2>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button size="icon" variant="ghost" className="h-8 w-8 hover:bg-secondary rounded-lg">
              <Plus className="w-4 h-4" />
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Add Source Document</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAdd} className="space-y-4 py-2">
              <div className="flex gap-2 p-1 bg-secondary rounded-lg">
                <Button 
                  type="button"
                  variant={type === "text" ? "default" : "ghost"} 
                  className="flex-1 h-8 rounded-md text-xs"
                  onClick={() => setType("text")}
                >
                  Plain Text
                </Button>
                <Button 
                  type="button"
                  variant={type === "web" ? "default" : "ghost"} 
                  className="flex-1 h-8 rounded-md text-xs"
                  onClick={() => setType("web")}
                >
                  Web Article / URL
                </Button>
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Document Name</label>
                <Input 
                  placeholder="e.g. Chapter 1 Notes" 
                  value={name} 
                  onChange={(e) => setName(e.target.value)}
                  className="rounded-lg"
                />
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">
                  {type === "text" ? "Content" : "URL or Article Text"}
                </label>
                <Textarea 
                  placeholder={type === "text" ? "Paste text content here..." : "Paste full article text or URL..."} 
                  value={content} 
                  onChange={(e) => setContent(e.target.value)}
                  className="min-h-[200px] resize-none rounded-lg"
                />
              </div>
              
              <DialogFooter>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsOpen(false)}
                  className="rounded-xl"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={!name.trim() || !content.trim() || createDoc.isPending}
                  className="rounded-xl"
                >
                  {createDoc.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                  Add Source
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
      
      <ScrollArea className="flex-1 p-3">
        {isLoading ? (
          <div className="flex justify-center p-8">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : documents.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center p-8 text-muted-foreground h-full space-y-3">
            <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center mb-2">
              <Database className="w-6 h-6 opacity-50" />
            </div>
            <p className="text-sm font-medium">No sources yet</p>
            <p className="text-xs max-w-[200px]">Add text or articles to ground the AI's answers.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {documents.map((doc) => (
              <div 
                key={doc.id} 
                className="group flex items-center justify-between p-3 rounded-xl hover:bg-secondary/50 border border-transparent hover:border-border/50 transition-all"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-background border border-border flex items-center justify-center flex-shrink-0 shadow-sm">
                    {doc.type === "web" ? <Globe className="w-4 h-4 text-primary/70" /> : <FileText className="w-4 h-4 text-primary/70" />}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{doc.name}</p>
                    <p className="text-xs text-muted-foreground capitalize">{doc.type}</p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => deleteDoc.mutate(doc.id)}
                  disabled={deleteDoc.isPending}
                  className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
