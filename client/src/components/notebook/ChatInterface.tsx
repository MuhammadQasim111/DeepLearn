import { useState, useRef, useEffect } from "react";
import { useAskQuestion } from "@/hooks/use-chat";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, Volume2, VolumeX, Bot, User, Loader2, Sparkles, BookOpen } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: { documentName: string; content: string }[];
};

export function ChatInterface({ notebookId }: { notebookId: number }) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "Hello! I am your AI tutor grounded in your provided sources. Ask me anything about the documents in this notebook.",
    }
  ]);
  const [input, setInput] = useState("");
  const [ttsEnabled, setTtsEnabled] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const askMutation = useAskQuestion(notebookId);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const speakText = (text: string) => {
    if (!ttsEnabled || !('speechSynthesis' in window)) return;
    
    window.speechSynthesis.cancel(); // Stop current
    
    // Strip markdown formatting roughly for speech
    const cleanText = text.replace(/[#*`_\[\]]/g, '');
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    window.speechSynthesis.speak(utterance);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || askMutation.isPending) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input.trim(),
    };
    
    setMessages((prev) => [...prev, userMessage]);
    setInput("");

    try {
      const response = await askMutation.mutateAsync({ question: userMessage.content });
      
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: response.answer,
        sources: response.sources,
      };
      
      setMessages((prev) => [...prev, assistantMessage]);
      speakText(response.answer);
    } catch (error) {
      // Error handled by mutation, but we could add a temporary error message
      console.error(error);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white border border-border/60 rounded-2xl shadow-sm overflow-hidden relative">
      <div className="flex items-center justify-between p-4 border-b border-border/50 bg-secondary/30 backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <div className="bg-primary/10 text-primary p-1.5 rounded-md">
            <Bot className="w-5 h-5" />
          </div>
          <h2 className="font-display font-semibold text-foreground">AI Tutor</h2>
        </div>
        <Button
          variant={ttsEnabled ? "default" : "outline"}
          size="sm"
          onClick={() => {
            if (ttsEnabled) window.speechSynthesis.cancel();
            setTtsEnabled(!ttsEnabled);
          }}
          className={`h-8 rounded-full px-3 ${ttsEnabled ? 'shadow-md shadow-primary/20' : ''}`}
        >
          {ttsEnabled ? <Volume2 className="w-4 h-4 mr-1.5" /> : <VolumeX className="w-4 h-4 mr-1.5 text-muted-foreground" />}
          {ttsEnabled ? "Voice On" : "Voice Off"}
        </Button>
      </div>

      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto minimal-scroll p-4 space-y-6"
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-4 max-w-[85%] ${
              msg.role === "user" ? "ml-auto flex-row-reverse" : "mr-auto"
            }`}
          >
            <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
              msg.role === "user" ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground border border-border"
            }`}>
              {msg.role === "user" ? <User className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
            </div>
            
            <div className="flex flex-col gap-2 min-w-0">
              <div className={`p-4 rounded-2xl ${
                msg.role === "user" 
                  ? "bg-primary text-primary-foreground rounded-tr-sm" 
                  : "bg-secondary/50 text-foreground border border-border/50 rounded-tl-sm shadow-sm"
              }`}>
                {msg.role === "user" ? (
                  <p className="whitespace-pre-wrap text-sm leading-relaxed">{msg.content}</p>
                ) : (
                  <div className="prose prose-sm dark:prose-invert max-w-none prose-p:leading-relaxed prose-pre:bg-muted prose-pre:border prose-pre:border-border">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                  </div>
                )}
              </div>
              
              {msg.sources && msg.sources.length > 0 && (
                <div className="flex flex-col gap-1.5 mt-1">
                  <div className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                    <BookOpen className="w-3 h-3" /> Sources
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {msg.sources.map((source, idx) => (
                      <div 
                        key={idx} 
                        className="text-xs bg-muted/50 border border-border/50 rounded-md px-2 py-1 flex items-center gap-1.5 text-muted-foreground"
                        title={source.content.substring(0, 150) + "..."}
                      >
                        {source.documentName}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
        {askMutation.isPending && (
          <div className="flex gap-4 max-w-[85%] mr-auto animate-pulse">
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-secondary text-secondary-foreground border border-border flex items-center justify-center">
              <Bot className="w-4 h-4" />
            </div>
            <div className="p-4 rounded-2xl bg-secondary/50 border border-border/50 rounded-tl-sm flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Thinking deeply...</span>
            </div>
          </div>
        )}
      </div>

      <div className="p-4 bg-background/50 backdrop-blur border-t border-border/50">
        <form onSubmit={handleSend} className="relative flex items-center">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about your documents..."
            className="w-full pr-12 py-6 rounded-xl bg-background border-border shadow-sm focus-visible:ring-primary/20 text-base"
            disabled={askMutation.isPending}
          />
          <Button 
            type="submit" 
            size="icon" 
            disabled={!input.trim() || askMutation.isPending}
            className="absolute right-2 h-9 w-9 rounded-lg shadow-sm transition-transform active:scale-95"
          >
            <Send className="w-4 h-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}
