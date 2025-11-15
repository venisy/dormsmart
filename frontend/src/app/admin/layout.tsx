'use client';

import Link from 'next/link';
import dynamic from 'next/dynamic';
import { usePathname, useRouter } from 'next/navigation';
import {
  Home,
  Users,
  Building,
  Wrench,
  LogOut,
  Settings,
  Bell,
  GraduationCap,
  UserPlus,
  Loader2,
} from 'lucide-react';

import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
  SidebarInset,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Logo } from '@/components/logo';
import { useMemo, useState, memo, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import type { Notification, User } from '@/lib/types';
import { mockUsers } from '@/lib/mock-data';
import { getStoredUser, getToken, logout as authLogout } from '@/lib/auth';


const Popover = dynamic(() => import('@/components/ui/popover').then(mod => mod.Popover), { ssr: false });
const PopoverContent = dynamic(() => import('@/components/ui/popover').then(mod => mod.PopoverContent), { ssr: false });
const PopoverTrigger = dynamic(() => import('@/components/ui/popover').then(mod => mod.PopoverTrigger), { ssr: false });


const NotificationItem = memo(({ notification }: { notification: Notification }) => {
  let icon = <Bell className="h-4 w-4" />;
  if (notification.type === 'new_student') icon = <UserCheck className="h-4 w-4" />;
  if (notification.type === 'maintenance_request') icon = <Wrench className="h-4 w-4" />;
  if (notification.type === 'dorm_choice') icon = <Building className="h-4 w-4" />;
  
  return (
    <div className="flex items-start gap-3">
      <div className="mt-1 text-accent">{icon}</div>
      <div className="flex-1">
        <p className="text-sm font-medium">{notification.title}</p>
        <p className="text-xs text-muted-foreground">{notification.message}</p>
        <p className="text-xs text-muted-foreground mt-1">
          {new Date(notification.createdAt).toLocaleDateString('fr-CA')}
        </p>
      </div>
    </div>
  );
});
NotificationItem.displayName = 'NotificationItem';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [isUserLoading, setIsUserLoading] = useState(true);
  const [isUnauthorized, setIsUnauthorized] = useState(false);
  const [pendingUsers, setPendingUsers] = useState<User[]>([]);

  // Check auth on mount
  useEffect(() => {
    const storedUser = getStoredUser();
    const token = getToken();

    if (!token || !storedUser) {
      router.push('/login');
      return;
    }

    if (storedUser.role !== 'admin') {
      setIsUnauthorized(true);
      return;
    }

    setUser(storedUser as any);
    setIsUserLoading(false);
  }, [router]);

  // Helper to normalize backend snake_case to frontend camelCase
  const normalizeUser = (raw: any): User => {
    return {
      id: raw.id,
      studentNumber: raw.student_number || raw.studentNumber,
      name: raw.name || raw.full_name || '',
      email: raw.email,
      whatsappNumber: raw.whatsapp_number || raw.whatsappNumber,
      role: raw.role,
      status: raw.status,
      classId: raw.class_id || raw.classId,
      dormId: raw.dorm_id || raw.dormId,
      roomNumber: raw.room_number || raw.roomNumber,
      photoUrl: raw.photo_url || raw.photoUrl || undefined,
    } as User;
  };

  useEffect(() => {
    // Fetch current user profile (if backend available). Fail quietly.
    const fetchProfile = async () => {
      try {
        const res = await fetch('/api/users/profile');
        if (!res.ok) return;
        const json = await res.json();
        if (json && json.user) setUser(normalizeUser(json.user));
      } catch (e) {
        // ignore - backend may not be configured yet
      } finally {
        setIsUserLoading(false);
      }
    };

    const fetchPending = async () => {
      try {
        const res = await fetch('/api/admin/students?status=pending');
        if (!res.ok) return;
        const json = await res.json();
        if (json && json.data) {
          const raw = Array.isArray(json.data) ? json.data : (Array.isArray(json.data?.data) ? json.data.data : []);
          setPendingUsers(raw.map((u: any) => normalizeUser(u)));
        }
      } catch (e) {
        // ignore
      }
    };

    fetchProfile();
    fetchPending();
  }, []);

  const handleLogout = async () => {
    try {
      const token = getToken();
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      if (token) {
        await fetch(`${apiUrl}/auth/logout`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });
      }
    } catch (e) {
      // ignore
    }
    // Clear auth and redirect
    authLogout();
    router.push('/login');
  };

  // Notifications logic (can be extended)
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const unreadCount = useMemo(() => {
    return notifications?.filter(n => !n.isRead).length ?? 0;
  }, [notifications]);

  const handleClearNotifications = async () => {
    // TODO: Connect to PHP backend API to clear notifications
    setNotifications([]);
  };
  
  const handleOpenNotifications = async () => {
    if (unreadCount === 0) return;
    // TODO: Connect to PHP backend API to mark notifications as read
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
  };

  const menuItems = [
    { href: '/admin/dashboard', label: 'Tableau de bord', icon: Home },
    { href: '/admin/classes', label: 'Gestion des Filières', icon: GraduationCap },
    { href: '/admin/students', label: 'Étudiants', icon: UserPlus },
    { href: '/admin/admins', label: 'Administrateurs', icon: Users },
    { href: '/admin/assignments', label: 'Gestion des Affectations', icon: Users },
    { href: '/admin/dorms', label: 'Bâtiments', icon: Building },
    { href: '/admin/maintenance', label: 'Maintenance', icon: Wrench },
    {
      href: '/settings',
      label: 'Paramètres',
      icon: Settings,
    }
  ];

  if (isUserLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader>
          <div className="flex items-center gap-3 p-2">
            <div className="bg-white rounded-full p-1.5">
                <Logo className="relative size-7 text-primary" />
            </div>
            <span className="text-lg font-semibold text-sidebar-foreground">
              DormSmart Admin
            </span>
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            {menuItems.map((item) => (
              <SidebarMenuItem key={item.href}>
                <SidebarMenuButton
                  asChild
                  isActive={pathname.startsWith(item.href)}
                  tooltip={item.label}
                >
                  <Link href={item.href}>
                    <item.icon />
                    <span>{item.label}</span>
                  </Link>
                </SidebarMenuButton>
                 {item.badge && item.badge > 0 ? (
                  <Badge variant="destructive" className="absolute right-2 top-1/2 -translate-y-1/2 h-5 w-5 justify-center p-0 text-xs">
                    {item.badge}
                  </Badge>
                ) : null}
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarContent>
        <SidebarFooter>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton onClick={handleLogout}>
                  <LogOut />
                  <span>Déconnexion</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <header className="flex h-14 items-center gap-4 border-b bg-card px-4 lg:h-[60px] lg:px-6">
          <SidebarTrigger className="md:hidden" />
          <div className="flex-1">
            {/* Can add breadcrumbs or page title here */}
          </div>
          <Popover onOpenChange={(open) => { if(open) handleOpenNotifications()}}>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="icon" className="rounded-full relative">
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <Badge variant="destructive" className="absolute -top-1 -right-1 h-4 w-4 justify-center p-0 text-xs">
                    {unreadCount}
                  </Badge>
                )}
                <span className="sr-only">Toggle notifications</span>
              </Button>
            </PopoverTrigger>
             <PopoverContent className="w-80" align="end">
              <div className="grid gap-4">
                <div className="space-y-2">
                  <h4 className="font-medium leading-none">Notifications</h4>
                  <p className="text-sm text-muted-foreground">
                    Nouvelles activités dans l'application.
                  </p>
                </div>
                <div className="grid gap-4">
                  {notifications && notifications.length > 0 ? (
                    <>
                      {notifications.map(notification => (
                        <Link href={notification.href || '#'} key={notification.id} className="block hover:bg-secondary -mx-2 px-2 py-1 rounded-md">
                          <NotificationItem notification={notification}/>
                        </Link>
                      ))}
                      <Button variant="outline" size="sm" onClick={handleClearNotifications}>
                        Tout effacer
                      </Button>
                    </>
                  ) : (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      Aucune nouvelle notification.
                    </p>
                  )}
                </div>
              </div>
            </PopoverContent>
          </Popover>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-9 w-9 rounded-full">
                {user ? (
                    <Avatar className="h-9 w-9">
                      <AvatarImage src={user.photoUrl} alt={user.name || 'Admin'} />
                      <AvatarFallback>{user.name ? user.name.substring(0,2).toUpperCase() : 'AD'}</AvatarFallback>
                    </Avatar>
                ) : null}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>{user?.name || user?.email}</DropdownMenuLabel>
              <DropdownMenuItem asChild>
                <Link href="/settings">
                  <Settings className="mr-2 h-4 w-4" />
                  <span>Paramètres</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout}>
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Déconnexion</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>
        <main className="flex-1 p-4 sm:p-6 bg-muted/40">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
