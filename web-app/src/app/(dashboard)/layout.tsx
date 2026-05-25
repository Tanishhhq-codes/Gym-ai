import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { BottomNav } from "@/components/layout/bottom-nav";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-transparent">
      <Sidebar />
      <main className="flex-1 lg:ml-[240px] px-4 py-6 sm:px-6 sm:py-8 pb-24 lg:pb-8 min-h-screen flex flex-col max-w-[1200px] mx-auto w-full">
        <Topbar />
        <div className="flex-1 animate-fade-up">
          {children}
        </div>
      </main>
      <BottomNav />
    </div>
  );
}

