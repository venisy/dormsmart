'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Users, BookOpen, Building2, Loader2, Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface AdminStats {
  totalStudents: number;
  totalClasses: number;
  totalDorms: number;
  pendingStudents: number;
}

interface Class {
  id: string;
  name: string;
  code: string;
  enrollmentCount: number;
  capacity: number;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [stats, setStats] = useState<AdminStats>({
    totalStudents: 0,
    totalClasses: 0,
    totalDorms: 0,
    pendingStudents: 0,
  });
  const [classes, setClasses] = useState<Class[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        
        // Fetch classes from backend API
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
        const classesRes = await fetch(`${apiUrl}/classes`);

        if (classesRes.ok) {
          const classesData = await classesRes.json();
          setClasses(classesData.data || []);
          setStats(prev => ({ ...prev, totalClasses: (classesData.data || []).length }));
        }
      } catch (error) {
        console.error('Failed to fetch admin data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  const statCards = [
    {
      title: 'Total Étudiants',
      value: stats.totalStudents,
      icon: Users,
      description: 'Gérer les étudiants',
      href: '/admin/students',
    },
    {
      title: 'Filières/Classes',
      value: stats.totalClasses,
      icon: BookOpen,
      description: 'Gérer les filières',
      href: '/admin/classes',
    },
    {
      title: 'Résidences',
      value: stats.totalDorms,
      icon: Building2,
      description: 'Gérer les dorms',
      href: '/admin/dorms',
    },
  ];

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Tableau de Bord Admin</h1>
          <p className="text-muted-foreground">Bienvenue dans le panneau d'administration</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        {statCards.map((stat) => (
          <Card key={stat.title} className="cursor-pointer hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <stat.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground mt-2">{stat.description}</p>
              <Button 
                variant="ghost" 
                size="sm" 
                className="mt-2 w-full"
                onClick={() => router.push(stat.href)}
              >
                Voir détails
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Actions Rapides</CardTitle>
          <CardDescription>Gestion rapide des éléments</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          <Button 
            variant="outline"
            className="justify-start"
            onClick={() => router.push('/admin/classes?action=create')}
          >
            <Plus className="mr-2 h-4 w-4" />
            Ajouter une filière
          </Button>
          <Button 
            variant="outline"
            className="justify-start"
            onClick={() => router.push('/admin/students')}
          >
            <Plus className="mr-2 h-4 w-4" />
            Gérer étudiants
          </Button>
          <Button 
            variant="outline"
            className="justify-start"
            onClick={() => router.push('/admin/dorms?action=create')}
          >
            <Plus className="mr-2 h-4 w-4" />
            Ajouter dorm
          </Button>
          <Button 
            variant="outline"
            className="justify-start"
            onClick={() => router.push('/settings')}
          >
            <Plus className="mr-2 h-4 w-4" />
            Paramètres
          </Button>
        </CardContent>
      </Card>

      {/* Recent Classes */}
      {classes.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Filières Récentes</CardTitle>
            <CardDescription>{classes.length} filière(s) créée(s)</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {classes.slice(0, 5).map((cls) => (
                <div key={cls.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <h3 className="font-medium">{cls.name}</h3>
                    <p className="text-sm text-muted-foreground">Code: {cls.code}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">{cls.enrollmentCount}/{cls.capacity}</p>
                    <p className="text-xs text-muted-foreground">Étudiants</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Empty State */}
      {classes.length === 0 && (
        <Card>
          <CardContent className="pt-6 text-center">
            <BookOpen className="h-12 w-12 mx-auto text-muted-foreground mb-4 opacity-50" />
            <p className="text-muted-foreground mb-4">Aucune filière créée</p>
            <Button onClick={() => router.push('/admin/classes?action=create')}>
              Créer la première filière
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
