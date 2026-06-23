import { BottomNav } from "./BottomNav";

export function AppLayout({ children, hideNav = false }: { children: React.ReactNode, hideNav?: boolean }) {
  return (
    <div className="min-h-[100dvh] w-full flex flex-col max-w-md mx-auto relative bg-background overflow-x-hidden">
      <main className={`flex-1 flex flex-col ${!hideNav ? 'pb-24' : ''}`}>
        {children}
      </main>
      {!hideNav && <BottomNav />}
    </div>
  );
}
