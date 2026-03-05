import { useState } from "react";
import { useNotes, useCreateNote, useDeleteNote } from "@/hooks/use-notes";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { PenLine, Trash2, Loader2, Save } from "lucide-react";
import ReactMarkdown from "react-markdown";

export function NotesManager({ notebookId }: { notebookId: number }) {
  const { data: notes = [], isLoading } = useNotes(notebookId);
  const createNote = useCreateNote(notebookId);
  const deleteNote = useDeleteNote(notebookId);
  
  const [content, setContent] = useState("");
  const [isWriting, setIsWriting] = useState(false);

  const handleSave = async () => {
    if (!content.trim()) {
      setIsWriting(false);
      return;
    }
    await createNote.mutateAsync({ content });
    setContent("");
    setIsWriting(false);
  };

  return (
    <div className="flex flex-col h-full bg-card border border-border/60 rounded-2xl shadow-sm overflow-hidden">
      <div className="flex items-center justify-between p-4 border-b border-border/50">
        <h2 className="font-display font-semibold text-foreground flex items-center gap-2">
          <PenLine className="w-4 h-4 text-muted-foreground" /> Personal Notes
        </h2>
        {!isWriting && (
          <Button 
            size="sm" 
            variant="outline" 
            onClick={() => setIsWriting(true)}
            className="h-8 text-xs rounded-full"
          >
            New Note
          </Button>
        )}
      </div>

      <ScrollArea className="flex-1 bg-secondary/20">
        <div className="p-4 space-y-4">
          {isWriting && (
            <div className="bg-background border border-border rounded-xl p-1 shadow-sm animate-in fade-in zoom-in-95 duration-200">
              <Textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write markdown here..."
                className="min-h-[120px] resize-none border-0 focus-visible:ring-0 text-sm"
                autoFocus
              />
              <div className="flex justify-end gap-2 p-2 border-t border-border/50">
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => setIsWriting(false)}
                  className="h-7 text-xs"
                >
                  Cancel
                </Button>
                <Button 
                  size="sm" 
                  onClick={handleSave} 
                  disabled={createNote.isPending || !content.trim()}
                  className="h-7 text-xs rounded-md shadow-sm"
                >
                  {createNote.isPending ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Save className="w-3 h-3 mr-1" />}
                  Save Note
                </Button>
              </div>
            </div>
          )}

          {isLoading ? (
            <div className="flex justify-center p-8">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : notes.length === 0 && !isWriting ? (
            <div className="flex flex-col items-center justify-center text-center p-8 text-muted-foreground h-full space-y-3 mt-10">
              <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center mb-2">
                <PenLine className="w-6 h-6 opacity-50" />
              </div>
              <p className="text-sm font-medium">No notes</p>
              <p className="text-xs">Jot down your thoughts and takeaways.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {notes.map((note) => (
                <div key={note.id} className="group bg-background border border-border/60 rounded-xl p-4 shadow-sm hover:shadow-md hover:border-border transition-all relative">
                  <div className="prose prose-sm dark:prose-invert max-w-none prose-p:leading-relaxed">
                    <ReactMarkdown>{note.content}</ReactMarkdown>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => deleteNote.mutate(note.id)}
                    className="absolute top-2 right-2 h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive bg-background/80 backdrop-blur-sm"
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
