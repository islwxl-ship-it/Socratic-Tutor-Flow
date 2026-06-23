import { AppLayout } from "@/components/layout/AppLayout";
import { useListTopics, getListTopicsQueryKey } from "@workspace/api-client-react";
import { Loader2, Target, AlertTriangle } from "lucide-react";
import { motion } from "framer-motion";
import { ResponsiveContainer, Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis } from "recharts";

export default function Heatmap() {
  const { data: topics, isLoading } = useListTopics({
    query: { queryKey: getListTopicsQueryKey() }
  });

  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-full">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </AppLayout>
    );
  }

  const weakTopics = topics?.filter(t => t.score < 0.4) || [];
  
  // Format for radar chart
  const radarData = topics?.slice(0, 8).map(t => ({
    subject: t.name,
    A: t.score * 100,
    fullMark: 100,
  })) || [];

  return (
    <AppLayout>
      <div className="flex flex-col h-full">
        <div className="px-4 pt-6 pb-4 bg-background z-10 border-b border-border/50">
          <h1 className="text-2xl font-bold">Тепловая карта</h1>
          <p className="text-sm text-muted-foreground mt-1">Оценка твоих знаний</p>
        </div>

        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-8 pb-24">
          
          {/* Radar Chart */}
          {radarData.length > 0 && (
            <div className="w-full aspect-square bg-card rounded-2xl border border-card-border p-4 shadow-sm">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                  <PolarGrid stroke="hsl(var(--border))" />
                  <PolarAngleAxis dataKey="subject" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                  <Radar name="Знания" dataKey="A" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.4} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Weak Topics */}
          {weakTopics.length > 0 && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2 text-destructive">
                <AlertTriangle className="w-5 h-5" />
                <h2 className="text-lg font-bold">Ахиллесова пята</h2>
              </div>
              <div className="grid gap-3">
                {weakTopics.map((topic, i) => (
                  <motion.div 
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    key={topic.id} 
                    className="flex items-center justify-between p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive"
                  >
                    <span className="font-bold">{topic.name}</span>
                    <span className="bg-destructive text-destructive-foreground px-2 py-1 rounded-md text-sm font-bold">
                      {Math.round(topic.score * 100)}%
                    </span>
                  </motion.div>
                ))}
              </div>
            </div>
          )}

          {/* All Topics Grid */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <Target className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-bold">Все темы</h2>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {topics?.map((topic, i) => {
                const score = topic.score;
                let colorClass = "bg-green-100 text-green-800 border-green-200 dark:bg-green-950/40 dark:text-green-400 dark:border-green-900/50";
                if (score < 0.4) colorClass = "bg-red-100 text-red-800 border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-900/50";
                else if (score < 0.7) colorClass = "bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-950/40 dark:text-yellow-400 dark:border-yellow-900/50";

                return (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.05 }}
                    key={topic.id}
                    className={`p-3 rounded-xl border flex flex-col gap-2 justify-between ${colorClass}`}
                  >
                    <span className="text-sm font-bold line-clamp-2 leading-tight">{topic.name}</span>
                    <div className="flex justify-between items-end mt-2">
                      <span className="text-xs opacity-80">{topic.subject}</span>
                      <span className="font-black text-lg">{Math.round(topic.score * 100)}%</span>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>

        </div>
      </div>
    </AppLayout>
  );
}
