import { AppLayout } from "@/components/layout/AppLayout";
import { useGetProfile, getGetProfileQueryKey, useUpdateProfile } from "@workspace/api-client-react";
import { User, LogOut, Loader2, Save } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";

const profileSchema = z.object({
  name: z.string().min(2, "Имя слишком короткое"),
  subject: z.enum(["ENT", "SAT"]),
  difficultyLevel: z.coerce.number().min(1).max(3),
});

export default function Settings() {
  const { toast } = useToast();
  const { data: profile, isLoading } = useGetProfile({
    query: { queryKey: getGetProfileQueryKey() }
  });
  
  const updateProfile = useUpdateProfile();

  const form = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: "",
      subject: "ENT",
      difficultyLevel: 1,
    },
    values: profile ? {
      name: profile.name,
      subject: profile.subject,
      difficultyLevel: profile.difficultyLevel,
    } : undefined
  });

  function onSubmit(data: z.infer<typeof profileSchema>) {
    updateProfile.mutate({ data }, {
      onSuccess: () => {
        toast({ title: "Сохранено", description: "Профиль успешно обновлен" });
      },
      onError: () => {
        toast({ title: "Ошибка", description: "Не удалось сохранить профиль", variant: "destructive" });
      }
    });
  }

  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-full">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="flex flex-col h-full">
        <div className="px-4 pt-6 pb-4 bg-background z-10 border-b border-border/50">
          <h1 className="text-2xl font-bold">Профиль</h1>
        </div>

        <div className="p-4 flex flex-col gap-6 overflow-y-auto">
          
          <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center text-primary">
                <User className="w-8 h-8" />
              </div>
              <div>
                <h2 className="text-xl font-bold">{profile?.name || "Студент"}</h2>
                <p className="text-sm text-muted-foreground mt-1">Уровень {profile?.difficultyLevel} • {profile?.subject}</p>
              </div>
            </CardContent>
          </Card>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Имя</FormLabel>
                    <FormControl>
                      <Input {...field} className="bg-card" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="subject"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Цель подготовки</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="bg-card">
                          <SelectValue placeholder="Выберите экзамен" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="ENT">ЕНТ (Национальный)</SelectItem>
                        <SelectItem value="SAT">SAT (Международный)</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="difficultyLevel"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Уровень сложности</FormLabel>
                    <Select onValueChange={(v) => field.onChange(Number(v))} defaultValue={String(field.value)}>
                      <FormControl>
                        <SelectTrigger className="bg-card">
                          <SelectValue placeholder="Выберите уровень" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="1">Базовый</SelectItem>
                        <SelectItem value="2">Средний</SelectItem>
                        <SelectItem value="3">Продвинутый</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button 
                type="submit" 
                className="w-full mt-4 h-12 rounded-xl"
                disabled={updateProfile.isPending}
              >
                {updateProfile.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                  <>
                    <Save className="w-5 h-5 mr-2" />
                    Сохранить настройки
                  </>
                )}
              </Button>
            </form>
          </Form>
        </div>
      </div>
    </AppLayout>
  );
}
