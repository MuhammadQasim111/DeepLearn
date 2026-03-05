import { useState } from "react";
import { Link } from "wouter";
import { AppLayout } from "@/components/layout/AppLayout";
import { useNotebooks, useCreateNotebook, useDeleteNotebook } from "@/hooks/use-notebooks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { BookMarked, Plus, ArrowRight, Trash2, Library, Loader2 } from "lucide-react";
import { format } from "date-fns";

export default function DashboardPage() {
  const { data: notebooks, isLoading } = useNotebooks();
  const createNotebook = useCreateNotebook();
  const deleteNotebook = useDeleteNotebook();
  
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    
    await createNotebook.mutateAsync({ name, description });
    setIsOpen(false);
    setName("");
    setDescription("");
  };

  return (
    <AppLayout>
      <div className="flex-1 p-6 md:p-10 w-full max-w-7xl mx-auto space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mt-4">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">Your Notebooks</h1>
            <p className="text-muted-foreground mt-2 text-lg">Organize your learning by topic or project.</p>
          </div>
          
          <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
              <Button className="rounded-xl px-6 py-5 shadow-lg shadow-primary/20 hover:shadow-xl hover:-translate-y-0.5 transition-all">
                <Plus className="w-5 h-5 mr-2" /> New Notebook
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle className="font-display text-xl">Create Notebook</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreate} className="space-y-4 pt-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Name</label>
                  <Input 
                    placeholder="e.g. History 101" 
                    value={name} 
                    onChange={(e) => setName(e.target.value)}
                    className="rounded-lg"
                    autoFocus
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Description (Optional)</label>
                  <Textarea 
                    placeholder="What will you learn about?" 
                    value={description} 
                    onChange={(e) => setDescription(e.target.value)}
                    className="rounded-lg resize-none min-h-[100px]"
                  />
                </div>
                <DialogFooter className="pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsOpen(false)} className="rounded-xl">Cancel</Button>
                  <Button type="submit" disabled={!name.trim() || createNotebook.isPending} className="rounded-xl">
                    {createNotebook.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                    Create
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-48 rounded-2xl bg-secondary border border-border/50"></div>
            ))}
          </div>
        ) : notebooks?.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center bg-secondary/30 rounded-3xl border border-dashed border-border">
            <div className="w-16 h-16 bg-primary/5 rounded-2xl flex items-center justify-center mb-6">
              <Library className="w-8 h-8 text-primary/40" />
            </div>
            <h3 className="font-display text-xl font-semibold mb-2">No notebooks yet</h3>
            <p className="text-muted-foreground max-w-sm mb-6">Create your first notebook to start curating sources and learning with AI.</p>
            <Button onClick={() => setIsOpen(true)} variant="outline" className="rounded-xl bg-background shadow-sm">
              <Plus className="w-4 h-4 mr-2" /> Create First Notebook
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {notebooks?.map((notebook) => (
              <div 
                key={notebook.id}
                className="group relative bg-card rounded-2xl p-6 border border-border shadow-sm hover:shadow-xl hover:border-primary/20 transition-all duration-300 flex flex-col h-full"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-primary/5 text-primary flex items-center justify-center">
                    <BookMarked className="w-6 h-6" />
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={(e) => { e.preventDefault(); deleteNotebook.mutate(notebook.id); }}
                    className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 opacity-0 group-hover:opacity-100 transition-opacity z-10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
                
                <h3 className="font-display text-xl font-bold mb-2 line-clamp-1">{notebook.name}</h3>
                <p className="text-muted-foreground text-sm flex-1 line-clamp-3 mb-6">
                  {notebook.description || "No description provided."}
                </p>
                
                <div className="mt-auto pt-4 border-t border-border/50 flex items-center justify-between">
                  <span className="text-xs text-muted-foreground font-medium">
                    {notebook.createdAt ? format(new Date(notebook.createdAt), "MMM d, yyyy") : ""}
                  </span>
                  
                  <Link href={`/notebook/${notebook.id}`} className="text-sm font-semibold text-primary flex items-center gap-1 hover:gap-2 transition-all before:absolute before:inset-0">
                    Open <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
