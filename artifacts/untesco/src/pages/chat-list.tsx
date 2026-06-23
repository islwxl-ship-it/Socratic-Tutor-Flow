import { AppLayout } from "@/components/layout/AppLayout";
import { useListConversations, getListConversationsQueryKey, useCreateConversation } from "@workspace/api-client-react";
import { MessageSquare, Plus, ChevronRight, Clock } from "lucide-react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { motion } from "framer-motion";

export default function ChatList() {
  const [, setLocation] = useLocation();
  const { data: conversations, isLoading } = useListConversations({
    query: { queryKey: getListConversationsQueryKey() }
  });

  const createChat = useCreateConversation();

  const handleNewChat = () => {
    createChat.mutate({ data: { title: "Новая сессия", subject: "Общее" } }, {
      onSuccess: (chat) => {
        setLocation(`/chat/${chat.id}`);
      }
    });
  };

  return (
    <AppLayout>
      <div className="flex flex-col h-full">
        <div className="px-4 pt-6 pb-4 flex justify-between items-center sticky top-0 bg-background/90 backdrop-blur-md z-10 border-b border-border/50">
          <h1 className="text-2xl font-bold">Чаты</h1>
          <Button 
            onClick={handleNewChat} 
            disabled={createChat.isPending}
            size="sm" 
            className="rounded-full rounded-tr-md rounded-br-md gap-2 pl-2"
          >
            <div className="bg-primary-foreground/20 rounded-full p-1">
              <Plus className="w-4 h-4" />
            </div>
            Новый
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3 pb-24">
          {isLoading ? (
            Array(5).fill(0).map((_, i) => (
              <div key={i} className="h-20 bg-secondary animate-pulse rounded-2xl" />
            ))
          ) : conversations?.length === 0 ? (
            <div className="flex flex-col items-center justify-center flex-1 text-center text-muted-foreground gap-4">
              <MessageSquare className="w-12 h-12 text-secondary-foreground/20" />
              <p>Нет активных чатов.<br/>Начни новую сессию!</p>
            </div>
          ) : (
            conversations?.map((chat, i) => (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                key={chat.id}
              >
                <Link href={`/chat/${chat.id}`}>
                  <div className="flex items-center p-4 bg-card border border-card-border rounded-2xl shadow-sm hover:border-primary/30 transition-colors cursor-pointer group">
                    <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center mr-4 group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                      <MessageSquare className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-foreground truncate">{chat.title}</h3>
                      <div className="flex items-center text-xs text-muted-foreground mt-1 gap-2">
                        <span className="bg-secondary px-2 py-0.5 rounded-full">{chat.subject}</span>
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3"/>{format(new Date(chat.createdAt), "dd MMM HH:mm")}</span>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-muted-foreground" />
                  </div>
                </Link>
              </motion.div>
            ))
          )}
        </div>
      </div>
    </AppLayout>
  );
}
