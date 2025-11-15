'use client';

import Link from 'next/link';
import dynamic from 'next/dynamic';
import { usePathname, useRouter } from 'next/navigation';
import {
  Home,
  Building,
  Wrench,
  LogOut,
  Settings,
  Menu,
  Bell,
  UserCheck,
  Users,
  Loader2,
} from 'lucide-react';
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
import type { Notification, User } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { mockUsers } from '@/lib/mock-data';
import { getStoredUser, getToken, logout as authLogout } from '@/lib/auth';


const Popover = dynamic(() => import('@/components/ui/popover').then(mod => mod.Popover), { ssr: false });
const PopoverContent = dynamic(() => import('@/components/ui/popover').then(mod => mod.PopoverContent), { ssr: false });
const PopoverTrigger = dynamic(() => import('@/components/ui/popover').then(mod => mod.PopoverTrigger), { ssr: false });
const Sheet = dynamic(() => import('@/components/ui/sheet').then(mod => mod.Sheet), { ssr: false });
const SheetContent = dynamic(() => import('@/components/ui/sheet').then(mod => mod.SheetContent), { ssr: false });
const SheetClose = dynamic(() => import('@/components/ui/sheet').then(mod => mod.SheetClose), { ssr: false });
const SheetTrigger = dynamic(() => import('@/components/ui/sheet').then(mod => mod.SheetTrigger), { ssr: false });


const menuItems = [
  { href: '/student/dashboard', label: 'Tableau de bord', icon: Home },
  { href: '/student/roommate', label: 'Colocation', icon: Users },
  { href: '/student/dorms', label: 'Bâtiments', icon: Building },
  { href: '/student/maintenance', label: 'Maintenance', icon: Wrench },
  { href: '/settings', label: 'Paramètres', icon: Settings },
];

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

export default function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [isUserLoading, setIsUserLoading] = useState(true);
  const [isUnauthorized, setIsUnauthorized] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);

  // Check auth on mount
  useEffect(() => {
    const storedUser = getStoredUser();
    const token = getToken();

    if (!token || !storedUser) {
      router.push('/login');
      return;
    }

    if (storedUser.role !== 'student') {
      setIsUnauthorized(true);
      return;
    }

    setUser(storedUser as any);
    setIsUserLoading(false);
  }, [router]);
  
  const unreadCount = useMemo(() => {
    // This will be connected to a backend later
    return notifications?.filter(n => !n.isRead).length ?? 0;
  }, [notifications]);

  const handleClearNotifications = async () => {
    setNotifications([]);
  };
  
  const handleOpenNotifications = async () => {
    if (unreadCount === 0) return;
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
  };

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

  if (isUserLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  if (isUnauthorized) {
    return (
      <div className="flex h-screen flex-col items-center justify-center">
        <h1 className="text-2xl font-bold mb-4">Access Denied</h1>
        <p className="text-muted-foreground mb-6">You don't have permission to access the student portal.</p>
        <Button onClick={handleLogout}>Go to Login</Button>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col">
      <header className="sticky top-0 flex h-16 items-center gap-4 border-b bg-card px-4 md:px-6 z-50">
        <div className="flex items-center gap-6">
          <Link
            href="/student"
            className="flex items-center gap-2 text-lg font-semibold"
          >
            <Logo className="relative h-8 w-8 text-primary" />
            <span className="font-bold text-lg">SupInternat</span>
          </Link>
          <nav className="hidden items-center gap-2 text-sm font-medium md:flex">
            {menuItems.map((item) => {
              const isActive = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 rounded-md px-3 py-2 transition-colors hover:bg-accent hover:text-accent-foreground ${
                    isActive ? 'bg-accent text-accent-foreground font-medium' : 'text-muted-foreground'
                  }`}
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="flex w-full items-center justify-end gap-4 md:ml-auto md:gap-2 lg:gap-4">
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
                    Dernières nouvelles pour vous.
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
                {user && (
                    <Avatar className="h-9 w-9">
                      <AvatarImage src={user.photoUrl} alt={user.name || 'Student'} />
                      <AvatarFallback>{user.name?.substring(0,2).toUpperCase() || 'ET'}</AvatarFallback>
                    </Avatar>
                )}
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
           <Sheet>
            <SheetTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="shrink-0 md:hidden"
              >
                <Menu className="h-5 w-5" />
                <span className="sr-only">Toggle navigation menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left">
              <nav className="grid gap-6 text-lg font-medium">
                <Link
                  href="/student"
                  className="flex items-center gap-2 text-lg font-semibold"
                >
                  <Logo className="relative h-6 w-6 text-primary" />
                  <span className="font-bold">SupInternat</span>
                </Link>
                {menuItems.map((item) => (
                  <SheetClose asChild key={item.href}>
                    <Link
                      href={item.href}
                      className={`hover:text-foreground ${
                        pathname === item.href ? 'text-foreground' : 'text-muted-foreground'
                      }`}
                    >
                      {item.label}
                    </Link>
                  </SheetClose>
                ))}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </header>
      <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 bg-muted/20">
        {children}
      </main>
    </div>
  );
}
