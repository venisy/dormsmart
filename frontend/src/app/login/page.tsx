'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useState, type FormEvent } from 'react';
import { Logo } from '@/components/logo';
import { useToast } from '@/hooks/use-toast';
import { AlertCircle, Loader2 } from 'lucide-react';
import { setAuth } from '@/lib/auth';

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleLoginSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    setError(null);
    
    const formData = new FormData(event.currentTarget);
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const response = await fetch(`${apiUrl}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        const errorMsg = data.error?.message || data.message || 'Email ou mot de passe incorrect';
        setError(errorMsg);
        setIsLoading(false);
        return;
      }

      // Check if account is pending (awaiting admin confirmation)
      if (data.data?.user?.status === 'pending') {
        setError('Votre compte est en attente de validation par un administrateur. Veuillez réessayer plus tard.');
        setIsLoading(false);
        return;
      }

      // Store token and redirect
      setAuth(data.data.user, data.data.token);

      toast({ title: 'Connexion réussie', description: 'Bienvenue!' });
      
      // Redirect based on role
      if (data.data.user?.role === 'admin') {
        router.push('/admin/dashboard');
      } else {
        router.push('/student/dashboard');
      }
    } catch (err) {
      setError('Erreur de connexion. Vérifiez votre connexion internet.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignupRedirect = () => {
    router.push('/signup');
  }

  return (
    <div 
      className="flex min-h-screen items-center justify-center p-4"
      style={{
        backgroundImage: 'url(/images/dormback.jpg)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed',
      }}
    >
      {/* Dark overlay for better text visibility */}
      <div className="absolute inset-0 bg-black/40" />
      
      <Card className="w-full max-w-md shadow-2xl relative z-10">
        <CardHeader className="text-center">
          <div className="flex items-center justify-center mb-4">
            <Logo className="relative h-12 w-12 text-primary" />
          </div>
          <CardTitle className="text-2xl font-bold">
            SupInternat
          </CardTitle>
          <CardDescription>
            Portail de gestion de résidence
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLoginSubmit} className="grid gap-4 mt-4">
            <div className="grid gap-2">
              <Label htmlFor="email-login">Email</Label>
              <Input
                id="email-login"
                name="email"
                type="email"
                placeholder="nom@exemple.com"
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password-login">Mot de passe</Label>
              <Input
                id="password-login"
                name="password"
                type="password"
                required
              />
            </div>

            {error && (
              <div className="flex items-center gap-2 text-sm text-destructive">
                <AlertCircle className="h-4 w-4" />
                <span>{error}</span>
              </div>
            )}
            
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Se connecter
            </Button>
            <Button type="button" variant="outline" className="w-full" onClick={handleSignupRedirect} disabled={isLoading}>
              Créer un compte étudiant
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
