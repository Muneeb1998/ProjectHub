import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cn } from '@/lib/utils';

type SidebarContextValue = {
  collapsed: boolean;
  isMobile: boolean;
  setCollapsed: React.Dispatch<React.SetStateAction<boolean>>;
};

const SidebarContext = React.createContext<SidebarContextValue | null>(null);

function useSidebar() {
  const context = React.useContext(SidebarContext);
  if (!context) throw new Error('Sidebar components must be used inside SidebarProvider.');
  return context;
}

function SidebarProvider({
  children,
  className,
}: React.ComponentProps<'div'>) {
  const [isMobile, setIsMobile] = React.useState(() =>
    window.matchMedia('(max-width: 640px)').matches,
  );
  const [collapsed, setCollapsed] = React.useState(() => {
    if (window.matchMedia('(max-width: 640px)').matches) return true;
    return window.localStorage.getItem('projecthub-sidebar') === 'collapsed';
  });

  React.useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 640px)');
    const update = () => setIsMobile(mediaQuery.matches);
    mediaQuery.addEventListener('change', update);
    return () => mediaQuery.removeEventListener('change', update);
  }, []);

  React.useEffect(() => {
    if (!isMobile) {
      window.localStorage.setItem('projecthub-sidebar', collapsed ? 'collapsed' : 'expanded');
    }
  }, [collapsed, isMobile]);

  return (
    <SidebarContext.Provider value={{ collapsed, isMobile, setCollapsed }}>
      <div data-slot="sidebar-provider" className={cn('flex min-h-dvh w-full', className)}>
        {children}
      </div>
    </SidebarContext.Provider>
  );
}

function Sidebar({
  className,
  children,
  closeLabel = 'Close navigation menu',
  ...props
}: React.ComponentProps<'aside'> & { closeLabel?: string }) {
  const { collapsed, isMobile, setCollapsed } = useSidebar();

  return (
    <>
      <div
        data-slot="sidebar-spacer"
        aria-hidden="true"
        className={cn(
          'block h-dvh shrink-0 transition-[width] duration-200',
          collapsed ? 'w-16' : 'w-16 min-[641px]:w-60',
        )}
      />
      {isMobile && !collapsed && (
        <button
          type="button"
          aria-label={closeLabel}
          className="fixed inset-0 z-40 cursor-default bg-black/45"
          onClick={() => setCollapsed(true)}
        />
      )}
      <aside
        data-slot="sidebar"
        data-state={collapsed ? 'collapsed' : 'expanded'}
        data-collapsible={collapsed ? 'icon' : undefined}
        className={cn(
          'group fixed inset-y-0 left-0 z-50 flex h-dvh flex-col border-r border-border bg-[var(--story-bg)] text-foreground transition-[width,transform] duration-200 ease-out',
          collapsed ? 'w-16' : 'w-60 max-[640px]:w-[min(15rem,calc(100vw-4rem))]',
          className,
        )}
        {...props}
      >
        {children}
      </aside>
    </>
  );
}

function SidebarHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="sidebar-header"
      className={cn('flex flex-col gap-3 p-3', className)}
      {...props}
    />
  );
}

function SidebarContent({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="sidebar-content"
      className={cn('flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-2 py-1', className)}
      {...props}
    />
  );
}

function SidebarFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="sidebar-footer"
      className={cn('mt-auto border-t border-border p-3', className)}
      {...props}
    />
  );
}

function SidebarGroup({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="sidebar-group" className={cn('min-w-0', className)} {...props} />;
}

function SidebarGroupLabel({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="sidebar-group-label"
      className={cn(
        'px-3 py-2 text-[11px] font-semibold tracking-[0.08em] text-muted-foreground group-data-[collapsible=icon]:sr-only',
        className,
      )}
      {...props}
    />
  );
}

function SidebarMenu({ className, ...props }: React.ComponentProps<'ul'>) {
  return <ul data-slot="sidebar-menu" className={cn('grid gap-1', className)} {...props} />;
}

function SidebarMenuItem({ className, ...props }: React.ComponentProps<'li'>) {
  return (
    <li
      data-slot="sidebar-menu-item"
      className={cn('relative min-w-0', className)}
      {...props}
    />
  );
}

function SidebarMenuButton({
  className,
  asChild = false,
  isActive = false,
  tooltip,
  ...props
}: React.ComponentProps<'button'> & {
  asChild?: boolean;
  isActive?: boolean;
  tooltip?: string;
}) {
  const { collapsed } = useSidebar();
  const Comp = asChild ? Slot : 'button';

  return (
    <Comp
      data-slot="sidebar-menu-button"
      data-active={isActive}
      title={collapsed ? tooltip : undefined}
      className={cn(
        'flex min-h-10 w-full items-center gap-3 rounded-md border-0 bg-transparent px-3 text-left text-sm text-muted-foreground transition-colors hover:bg-primary/10 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0',
        isActive && 'bg-primary/15 font-medium text-primary hover:text-primary',
        className,
      )}
      {...props}
    />
  );
}

function SidebarMenuSub({ className, ...props }: React.ComponentProps<'ul'>) {
  return (
    <ul
      data-slot="sidebar-menu-sub"
      className={cn(
        'ml-5 grid gap-1 border-l border-border py-1 pl-3 group-data-[collapsible=icon]:hidden',
        className,
      )}
      {...props}
    />
  );
}

function SidebarMenuSubItem({ className, ...props }: React.ComponentProps<'li'>) {
  return <li data-slot="sidebar-menu-sub-item" className={cn('min-w-0', className)} {...props} />;
}

function SidebarMenuSubButton({
  className,
  asChild = false,
  isActive = false,
  ...props
}: React.ComponentProps<'button'> & { asChild?: boolean; isActive?: boolean }) {
  const Comp = asChild ? Slot : 'button';

  return (
    <Comp
      data-slot="sidebar-menu-sub-button"
      data-active={isActive}
      className={cn(
        'flex min-h-9 w-full items-center gap-2 rounded-md border-0 bg-transparent px-2 text-left text-xs text-muted-foreground transition-colors hover:bg-primary/10 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        isActive && 'bg-primary/10 font-medium text-primary',
        className,
      )}
      {...props}
    />
  );
}

function SidebarTrigger({
  className,
  onClick,
  ...props
}: React.ComponentProps<'button'>) {
  const { collapsed, setCollapsed } = useSidebar();

  return (
    <button
      data-slot="sidebar-trigger"
      type="button"
      className={cn(
        'inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        className,
      )}
      aria-pressed={!collapsed}
      onClick={(event) => {
        onClick?.(event);
        setCollapsed((value) => !value);
      }}
      {...props}
    />
  );
}

export {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
};
