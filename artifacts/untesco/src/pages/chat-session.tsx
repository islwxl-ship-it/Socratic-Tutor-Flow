import { AppLayout } from "@/components/layout/AppLayout";
import { useGetConversation, getGetConversationQueryKey, useGenerateMetaphor, Message } from "@workspace/api-client-react";
import { ArrowLeft, Send, Sparkles, Loader2, Lightbulb } from "lucide-react";
import { Link, useParams } from "wouter";
import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export default function ChatSession() {
  const params = useParams();
  const id = Number(params.id);
  const { toast } = useToast();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: conversation, isLoading } = useGetConversation(id, {
    query: { queryKey: getGetConversationQueryKey(id) }
  });

  const generateMetaphor = useGenerateMetaphor();
  const [metaphor, setMetaphor] = useState<string | null>(null);

  // Initialize messages
  useEffect(() => {
    if (conversation?.messages && messages.length === 0) {
      setMessages(conversation.messages);
    }
  }, [conversation, messages.length]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isStreaming) return;
    
    const userContent = input.trim();
    setInput("");
    
    const tempUserMsg: Message = {
      id: Date.now(),
      conversationId: id,
      role: "user",
      content: userContent,
      createdAt: new Date().toISOString()
    };
    
    const tempAiMsg: Message = {
      id: Date.now() + 1,
      conversationId: id,
      role: "assistant",
      content: "",
      createdAt: new Date().toISOString()
    };

    setMessages(prev => [...prev, tempUserMsg, tempAiMsg]);
    setIsStreaming(true);

    try {
      const response = await fetch(`${import.meta.env.BASE_URL}api/conversations/${id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: userContent }),
      });
      
      const reader = response.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let aiContent = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        
        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const dataStr = line.slice(6);
            if (dataStr === "[DONE]") continue;
            
            try {
              const data = JSON.parse(dataStr);
              if (data.done) {
                setIsStreaming(false);
              } else if (data.content) {
                aiContent += data.content;
                setMessages(prev => {
                  const newMsgs = [...prev];
                  newMsgs[newMsgs.length - 1].content = aiContent;
                  return newMsgs;
                });
              }
            } catch (e) {
              console.error("SSE parse error", e, dataStr);
            }
          }
        }
      }
    } catch (e) {
      console.error(e);
      setIsStreaming(false);
      toast({ title: "Ошибка", description: "Не удалось отправить сообщение", variant: "destructive" });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleMetaphor = () => {
    const lastUserMsg = [...messages].reverse().find(m => m.role === "user");
    if (!lastUserMsg || !conversation) return;

    generateMetaphor.mutate({ 
      data: { 
        topic: conversation.subject, 
        context: lastUserMsg.content 
      } 
    }, {
      onSuccess: (res) => {
        setMetaphor(res.metaphor);
        setTimeout(scrollToBottom, 100);
      }
    });
  };

  if (isLoading) {
    return (
      <AppLayout hideNav>
        <div className="flex items-center justify-center h-full">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout hideNav>
      <div className="flex flex-col h-[100dvh]">
        {/* Header */}
        <div className="px-4 py-3 bg-background/90 backdrop-blur-md z-10 border-b border-border/50 flex items-center gap-3 shrink-0">
          <Link href="/chat">
            <Button variant="ghost" size="icon" className="rounded-full w-10 h-10 -ml-2 text-muted-foreground">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div className="flex-1 min-w-0">
            <h1 className="font-bold truncate text-base">{conversation?.title}</h1>
            <p className="text-xs text-muted-foreground">{conversation?.subject}</p>
          </div>
          <Button 
            variant="outline" 
            size="sm" 
            className="rounded-full gap-1 border-primary/20 text-primary hover:bg-primary/10"
            onClick={handleMetaphor}
            disabled={generateMetaphor.isPending || messages.length === 0}
          >
            {generateMetaphor.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span className="hidden sm:inline">Аналогия</span>
          </Button>
        </div>

        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
          <div className="text-center text-xs text-muted-foreground my-4 opacity-70">
            UNTesco ведет к ответу, но не дает его напрямую.
          </div>
          
          <AnimatePresence initial={false}>
            {messages.map((msg, i) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={cn(
                  "flex max-w-[85%]",
                  msg.role === "user" ? "self-end" : "self-start"
                )}
              >
                <div className={cn(
                  "px-4 py-3 rounded-2xl text-sm leading-relaxed",
                  msg.role === "user" 
                    ? "bg-primary text-primary-foreground rounded-tr-sm shadow-md" 
                    : "bg-card border border-card-border text-card-foreground rounded-tl-sm shadow-sm"
                )}>
                  {msg.role === "assistant" && msg.content === "" && isStreaming && i === messages.length - 1 ? (
                    <div className="flex gap-1 items-center h-5 px-1">
                      <span className="w-1.5 h-1.5 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-1.5 h-1.5 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-1.5 h-1.5 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  ) : (
                    <div className="whitespace-pre-wrap break-words">{msg.content}</div>
                  )}
                </div>
              </motion.div>
            ))}

            {metaphor && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="self-center w-full max-w-[95%] my-2"
              >
                <Card className="bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900/50 shadow-sm">
                  <CardContent className="p-4 flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-amber-100 dark:bg-amber-900 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
                      <Lightbulb className="w-4 h-4" />
                    </div>
                    <div className="text-sm text-amber-900 dark:text-amber-100/90 leading-relaxed italic">
                      "{metaphor}"
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
          <div ref={messagesEndRef} className="h-2" />
        </div>

        {/* Input Area */}
        <div className="p-3 bg-background border-t border-border shrink-0 pb-safe">
          <div className="flex items-end gap-2 max-w-3xl mx-auto relative">
            <Textarea
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Введи свой вопрос или мысль..."
              className="min-h-[50px] max-h-[120px] rounded-2xl resize-none py-3 px-4 pr-12 bg-card text-base focus-visible:ring-1"
              disabled={isStreaming}
            />
            <Button 
              size="icon" 
              onClick={handleSend}
              disabled={!input.trim() || isStreaming}
              className="absolute right-2 bottom-1.5 w-9 h-9 rounded-full shrink-0"
            >
              <Send className="w-4 h-4 ml-0.5" />
            </Button>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
