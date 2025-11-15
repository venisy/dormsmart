'use client';

import { useState, useEffect, type FormEvent } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import type { User } from '@/lib/types';
import { Loader2, ChevronLeft, Moon, Sun, Monitor } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Logo } from '@/components/logo';
import { useTheme } from 'next-themes';
import { getStoredUser, getToken, logout as authLogout } from '@/lib/auth';

function ThemeSwitcher() {
  const { setTheme } = useTheme();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Thème</CardTitle>
        <CardDescription>Choisissez l'apparence de l'application.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 gap-2">
          <Button variant="outline" onClick={() => setTheme('light')}>
            <Sun className="mr-2 h-4 w-4" />
            Clair
          </Button>
          <Button variant="outline" onClick={() => setTheme('dark')}>
            <Moon className="mr-2 h-4 w-4" />
            Sombre
          </Button>
          <Button variant="outline" onClick={() => setTheme('system')}>
            <Monitor className="mr-2 h-4 w-4" />
            Système
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function SettingsPage() {
  const [user, setUser] = useState<User | null>(null);
  const [isUserLoading, setIsUserLoading] = useState(true);

  const [name, setName] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const token = getToken();
        if (!token) {
          router.push('/login');
          return;
        }

        // Try to get user from localStorage first (already fetched from login)
        const userData = getStoredUser();
        if (userData) {
          setUser(userData);
          setName(userData.name || '');
          setWhatsappNumber(userData.whatsapp_number || userData.whatsappNumber || '');
          setIsUserLoading(false);
          return;
        }

        // Otherwise fetch from backend
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
        const response = await fetch(`${apiUrl}/users/profile`, {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const data = await response.json();
          const userData = data.user || data.data;
          setUser(userData);
          setName(userData.name || '');
          setWhatsappNumber(userData.whatsapp_number || userData.whatsappNumber || '');
          localStorage.setItem('user', JSON.stringify(userData));
        } else if (response.status === 401) {
          // Token expired
          authLogout();
          router.push('/login');
        }
      } catch (error) {
        console.error('Error fetching user:', error);
      } finally {
        setIsUserLoading(false);
      }
    };

    fetchUser();
  }, [router]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user) return;

    setIsSaving(true);
    try {
      const token = localStorage.getItem('token');
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const response = await fetch(`${apiUrl}/users/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          name,
          whatsapp_number: whatsappNumber,
        }),
      });

      if (response.ok) {
        // Update local storage with new user info
        const updatedUser = { ...user, name, whatsapp_number: whatsappNumber };
        setUser(updatedUser);
        localStorage.setItem('user', JSON.stringify(updatedUser));
        
        toast({
          title: 'Succès',
          description: 'Vos informations ont été sauvegardées avec succès.',
        });
      } else if (response.status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        router.push('/login');
      } else {
        throw new Error('Failed to update profile');
      }
    } catch (error) {
      console.error('Error updating profile: ', error);
      toast({
        title: 'Erreur',
        description: 'Impossible de mettre à jour le profil.',
        variant: 'destructive',
      });
    }
    setIsSaving(false);
  };

  const goBack = () => {
    const userRole = user?.role || (typeof window !== 'undefined' ? localStorage.getItem('userRole') : null);
    if (userRole === 'admin') {
      router.push('/admin/dashboard');
    } else if (userRole === 'student') {
      router.push('/student/dashboard');
    } else {
      router.back();
    }
  };

  const handleLogout = () => {
    authLogout();
    router.push('/login');
  };

  if (isUserLoading) {
    return (
      <div className="flex justify-center items-center h-full">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="ml-4">Chargement des paramètres...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" className="h-8 w-8" onClick={goBack}>
          <ChevronLeft className="h-4 w-4" />
          <span className="sr-only">Back</span>
        </Button>
        <div className="bg-background rounded-full p-1.5">
          <Logo className="relative h-8 w-8 text-primary" />
        </div>
        <div>
          <h1 className="text-3xl font-bold">Paramètres du Compte</h1>
          <p className="text-muted-foreground">
            Gérez les informations de votre profil.
          </p>
        </div>
      </div>

      {/* User Profile Settings */}
      <Card>
        <form onSubmit={handleSubmit}>
          <CardHeader>
            <CardTitle>Informations Personnelles</CardTitle>
            <CardDescription>
              Mettez à jour vos informations de contact. Le nom et l'email ne peuvent pas être modifiés.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nom complet</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={isSaving}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="whatsapp">Numéro WhatsApp</Label>
              <Input
                id="whatsapp"
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                placeholder="+212612345678"
                disabled={isSaving}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                value={user?.email || ''}
                disabled
                className="cursor-not-allowed bg-muted/50"
              />
            </div>
          </CardContent>
          <CardFooter>
            <Button type="submit" disabled={isSaving}>
              {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Sauvegarder les changements
            </Button>
          </CardFooter>
        </form>
      </Card>

      {/* Theme Settings */}
      <div className="space-y-6">
        <div className="relative mt-6">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-muted/40 px-2 text-muted-foreground">Affichage</span>
          </div>
        </div>
        <ThemeSwitcher />
      </div>

      {/* Logout */}
      <div className="space-y-6">
        <div className="relative mt-6">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-muted/40 px-2 text-muted-foreground">Session</span>
          </div>
        </div>
        <Button variant="destructive" className="w-full" onClick={handleLogout}>
          Se déconnecter
        </Button>
      </div>
    </div>
  );
}
