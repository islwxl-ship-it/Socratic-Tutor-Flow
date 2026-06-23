import { AppLayout } from "@/components/layout/AppLayout";
import { useGetDashboard, getGetDashboardQueryKey } from "@workspace/api-client-react";
import { Flame, Brain, Clock, ChevronRight, Play } from "lucide-react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

export default function Dashboard() {
  const { data: dashboard, isLoading } = useGetDashboard({
    query: { queryKey: getGetDashboardQueryKey() }
  });

  if (isLoading) {
    return (
      <AppLayout>
        <div className="p-4 flex flex-col gap-4 animate-pulse">
          <div className="h-32 bg-secondary rounded-2xl" />
          <div className="h-24 bg-secondary rounded-2xl" />
          <div className="h-48 bg-secondary rounded-2xl" />
        </div>
      </AppLayout>
    );
  }

  const stats = dashboard;

  return (
    <AppLayout>
      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-6">
        
        {/* Header & Streak */}
        <div className="flex justify-between items-start pt-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Привет!</h1>
            <p className="text-muted-foreground mt-1 text-sm">Продолжим обучение?</p>
          </div>
          <div className="flex items-center gap-1.5 bg-orange-100 dark:bg-orange-950/40 text-orange-600 dark:text-orange-500 px-3 py-1.5 rounded-full font-bold">
            <Flame className="w-5 h-5" />
            <span>{stats?.streakDays || 0} дн.</span>
          </div>
        </div>

        {/* Quick Action */}
        <Card className="bg-primary border-none text-primary-foreground shadow-lg shadow-primary/20">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="flex flex-col gap-1">
              <h2 className="text-lg font-bold">Новая сессия</h2>
              <p className="text-primary-foreground/80 text-sm">ENT или SAT, любая тема</p>
            </div>
            <Button size="icon" variant="secondary" className="rounded-full w-12 h-12 text-primary" asChild>
              <Link href="/chat">
                <Play fill="currentColor" className="w-5 h-5 ml-1" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        {/* Mini Stats */}
        <div className="grid grid-cols-2 gap-4">
          <Card>
            <CardContent className="p-4 flex flex-col gap-2">
              <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
              <p className="text-2xl font-bold">{stats?.todaySessionCount || 0}</p>
              <p className="text-xs text-muted-foreground">Сессий сегодня</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex flex-col gap-2">
              <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                <Brain className="w-4 h-4" />
              </div>
              <p className="text-2xl font-bold">{stats?.totalSessions || 0}</p>
              <p className="text-xs text-muted-foreground">Всего сессий</p>
            </CardContent>
          </Card>
        </div>

        {/* Top Topics Preview */}
        {stats?.topTopics && stats.topTopics.length > 0 && (
          <div className="flex flex-col gap-3">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-bold">Сильные темы</h3>
              <Link href="/heatmap" className="text-sm text-primary font-medium flex items-center">
                Все <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="flex flex-col gap-3">
              {stats.topTopics.slice(0, 3).map((topic, i) => (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  key={topic.id}
                  className="flex flex-col gap-2"
                >
                  <div className="flex justify-between text-sm">
                    <span className="font-medium truncate pr-4">{topic.name}</span>
                    <span className="text-emerald-500 font-bold">{Math.round(topic.score * 100)}%</span>
                  </div>
                  <Progress value={topic.score * 100} className="h-1.5" />
                </motion.div>
              ))}
            </div>
          </div>
        )}

      </div>
    </AppLayout>
  );
}
