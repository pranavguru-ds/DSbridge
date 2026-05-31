import { Link, useLocation } from 'react-router-dom';
import { useAuthContext } from '@/contexts/AuthContext';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Button } from '@/components/ui/button';
import { useHasPageAccess } from '@/hooks/usePageAccess';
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
} from '@/components/ui/sidebar';
import {
  LayoutDashboard,
  Target,
  FileText,
  Settings,
  Users,
  LogOut,
  ArrowRightLeft,
  Package,
  Calculator,
  FileSpreadsheet,
  Activity,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const adminNavItems = [
  { title: 'Users', url: '/users', icon: Users },
  { title: 'Settings', url: '/admin', icon: Settings },
];

export function AppSidebar() {
  const location = useLocation();
  const { isAdmin, profile, signOut } = useAuthContext();
  const { state } = useSidebar();
  const isCollapsed = state === 'collapsed';

  // Check page access for role-based navigation
  const hasDashboardAccess = useHasPageAccess('dashboard');
  const hasOpportunitiesAccess = useHasPageAccess('opportunities');
  const hasInvoicesAccess = useHasPageAccess('invoices');
  const hasDeliveryAccess = useHasPageAccess('delivery');
  const hasEstimatesAccess = useHasPageAccess('estimates');
  const hasProposalAccess = useHasPageAccess('estimates'); // Share with estimates

  const mainNavItems = [
    { title: 'Dashboard', url: '/', icon: LayoutDashboard, hasAccess: hasDashboardAccess || isAdmin },
    { title: 'Health Score', url: '/health', icon: Activity, hasAccess: hasDashboardAccess || hasOpportunitiesAccess || isAdmin },
    { title: 'Opportunities', url: '/opportunities', icon: Target, hasAccess: hasOpportunitiesAccess || isAdmin },
    { title: 'Estimates', url: '/estimates', icon: Calculator, hasAccess: hasEstimatesAccess || isAdmin },
    { title: 'Proposal', url: '/proposal', icon: FileSpreadsheet, hasAccess: hasProposalAccess || isAdmin },
    { title: 'Invoices', url: '/invoices', icon: FileText, hasAccess: hasInvoicesAccess || isAdmin },
    { title: 'Delivery', url: '/delivery', icon: Package, hasAccess: hasDeliveryAccess || isAdmin },
  ].filter(item => item.hasAccess);

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border">
      <SidebarHeader className="p-4">
        <Link to="/" className="flex items-center gap-3">
          <div className={cn(
            "flex items-center justify-center rounded-lg bg-primary text-primary-foreground",
            isCollapsed ? "h-10 w-10" : "h-10 w-10"
          )}>
            <ArrowRightLeft className="h-5 w-5" />
          </div>
          {!isCollapsed && (
            <span className="font-semibold text-lg text-sidebar-foreground">DS Bridge</span>
          )}
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-2">
        <SidebarGroup>
          <SidebarGroupLabel className={cn(isCollapsed && 'sr-only')}>
            Main Menu
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainNavItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive(item.url)}
                    tooltip={item.title}
                  >
                    <Link to={item.url}>
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {isAdmin && (
          <SidebarGroup>
            <SidebarGroupLabel className={cn(isCollapsed && 'sr-only')}>
              Admin
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {adminNavItems.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      asChild
                      isActive={isActive(item.url)}
                      tooltip={item.title}
                    >
                      <Link to={item.url}>
                        <item.icon className="h-4 w-4" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarFooter className="p-4 space-y-3">
        {!isCollapsed && profile && (
          <div className="flex items-center gap-3 px-2">
            <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
              <span className="text-sm font-medium text-primary">
                {(profile.full_name || profile.email)?.[0]?.toUpperCase() || 'U'}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-sidebar-foreground truncate">
                {profile.full_name || 'User'}
              </p>
              <p className="text-xs text-sidebar-foreground/60 truncate">
                {profile.email}
              </p>
            </div>
          </div>
        )}
        
        <div className={cn('flex items-center', isCollapsed ? 'flex-col gap-2' : 'justify-between')}>
          <ThemeToggle />
          <Button
            variant="ghost"
            size="icon"
            onClick={signOut}
            className="text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
