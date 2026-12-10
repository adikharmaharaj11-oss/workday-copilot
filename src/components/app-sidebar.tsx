import { Link, useRouterState } from "@tanstack/react-router";
import {
  CalendarCheck,
  LayoutDashboard,
  MessagesSquare,
  SearchCheck,
  Settings,
  ShieldCheck,
} from "lucide-react";

import { Logo } from "@/components/logo";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";

export const NAV_ITEMS = [
  { title: "Dashboard", to: "/", icon: LayoutDashboard },
  { title: "Task Planner", to: "/planner", icon: CalendarCheck },
  { title: "Research Assistant", to: "/research", icon: SearchCheck },
  { title: "AI Chat", to: "/chat", icon: MessagesSquare },
  { title: "Settings", to: "/settings", icon: Settings },
] as const;

export function AppSidebar() {
  const { setOpenMobile } = useSidebar();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center gap-3 px-1 py-2">
          <Logo className="size-8 shrink-0" />
          <div className="min-w-0 leading-tight group-data-[collapsible=icon]:hidden">
            <p className="truncate font-display text-sm font-semibold text-sidebar-accent-foreground">
              AI Workplace
            </p>
            <p className="truncate text-xs text-muted-foreground">Productivity Assistant</p>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {NAV_ITEMS.map((item) => (
                <SidebarMenuItem key={item.to}>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname === item.to}
                    tooltip={item.title}
                    className="h-10 data-[active=true]:bg-primary/15 data-[active=true]:text-primary-foreground data-[active=true]:[&>svg]:text-primary"
                  >
                    <Link to={item.to} onClick={() => setOpenMobile(false)}>
                      <item.icon />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <div className="flex items-start gap-2 rounded-lg border border-sidebar-border bg-sidebar-accent/50 p-3 text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
          <p>AI output can be wrong. Review it before you rely on it.</p>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
