import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import LogoutButton from "@/components/LogoutButton";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-60 flex-shrink-0 border-r border-slate-200 bg-white sm:flex sm:flex-col">
        <div className="border-b border-slate-200 px-5 py-5">
          <Link href="/dashboard" className="block">
            <h1 className="text-base font-semibold tracking-tight">
              Team Tasks
            </h1>
            <p className="text-xs text-slate-500">タスク管理</p>
          </Link>
        </div>
        <nav className="flex-1 space-y-1 px-3 py-4 text-sm">
          <SidebarLink href="/dashboard" label="Dashboard" />
          <SidebarLink href="/projects" label="Projects" />
          <SidebarLink href="/tasks" label="All Tasks" />
          <SidebarLink href="/my-tasks" label="My Task Box" />
        </nav>
        <div className="border-t border-slate-200 px-5 py-4 text-sm">
          <div className="font-medium">{user.name}</div>
          <div className="truncate text-xs text-slate-500">{user.email}</div>
          <LogoutButton />
        </div>
      </aside>
      <main className="flex-1">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-3 sm:hidden">
          <Link href="/dashboard" className="font-semibold">
            Team Tasks
          </Link>
          <LogoutButton />
        </header>
        <div className="px-4 py-6 sm:px-8 sm:py-8">{children}</div>
      </main>
    </div>
  );
}

function SidebarLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="block rounded-md px-3 py-2 text-slate-700 hover:bg-slate-100"
    >
      {label}
    </Link>
  );
}
