'use client';

import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Building, Wrench, BellDot, Home, BedDouble } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { type MaintenanceRequest, type User, type Dorm } from "@/lib/types";
import { useMemo, useState } from 'react';
import { mockUsers, mockDorms, mockMaintenanceRequests } from "@/lib/mock-data";


export default function StudentDashboardPage() {
  const [currentUser] = useState<User | undefined>(mockUsers.find(u => u.role === 'student' && u.status === 'active'));
  const [dorms] = useState<Dorm[]>(mockDorms);
  const [allUserRequests] = useState<MaintenanceRequest[]>(
      currentUser ? mockMaintenanceRequests.filter(r => r.studentId === currentUser.id) : []
  );

  const userRequests = useMemo(() => allUserRequests.slice(0, 3), [allUserRequests]);

  if (!currentUser) {
     return (
        <div className="flex items-center justify-center h-screen -mt-16">
            <Card className="max-w-md mx-auto flex flex-col items-center justify-center p-8 text-center">
                <CardHeader>
                    <CardTitle className="font-headline text-2xl">Aucun étudiant actif trouvé</CardTitle>
                    <CardDescription>Les données de démonstration n'incluent pas d'étudiant actif.</CardDescription>
                </CardHeader>
                <CardContent>
                    <BellDot className="w-16 h-16 text-primary mx-auto mb-4"/>
                </CardContent>
            </Card>
        </div>
     );
  }

  if (currentUser.status !== 'active') {
    return (
        <div className="flex items-center justify-center h-screen -mt-16">
            <Card className="max-w-md mx-auto flex flex-col items-center justify-center p-8 text-center">
                <CardHeader>
                    <CardTitle className="font-headline text-2xl">Compte en attente de validation</CardTitle>
                    <CardDescription>Votre compte doit être validé par un administrateur avant que vous puissiez accéder au tableau de bord.</CardDescription>
                </CardHeader>
                <CardContent>
                    <BellDot className="w-16 h-16 text-primary mx-auto mb-4"/>
                    <p className="text-muted-foreground">Veuillez patienter. Vous recevrez une notification une fois votre compte approuvé.</p>
                </CardContent>
            </Card>
        </div>
    );
  }

  const assignedDorm = dorms?.find(d => d.id === currentUser.dormId);

  return (
    <div className="grid gap-8">
      <div>
        <h1 className="font-headline text-3xl font-bold">Bonjour, {currentUser.name.split(' ')[0]}!</h1>
        <p className="text-muted-foreground">Bienvenue sur votre espace personnel.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Mon Bâtiment</CardTitle>
              <Home className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{assignedDorm?.name || 'N/A'}</div>
            <p className="text-xs text-muted-foreground">Votre résidence actuelle</p>
          </CardContent>
        </Card>
        <Card>
           <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Ma Chambre</CardTitle>
              <BedDouble className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
           <CardContent>
            <div className="text-2xl font-bold">{currentUser.roomNumber || 'N/A'}</div>
            <p className="text-xs text-muted-foreground">Votre espace personnel</p>
          </CardContent>
        </Card>
        <Card>
           <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Mes Requêtes</CardTitle>
              <Wrench className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
           <CardContent>
               <div className="text-2xl font-bold">{allUserRequests?.filter(r => r.status !== 'completed').length || 0} en cours</div>
            <p className="text-xs text-muted-foreground">Demandes de maintenance actives</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Mes Demandes de Maintenance Récentes</CardTitle>
          </CardHeader>
          <CardContent>
             {userRequests && userRequests.length > 0 ? (
                <Table>
                <TableHeader>
                    <TableRow>
                    <TableHead>Description</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Statut</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {userRequests.map((request) => (
                    <TableRow key={request.id}>
                        <TableCell className="max-w-xs truncate">{request.description}</TableCell>
                        <TableCell>{new Date(request.createdAt).toLocaleDateString('fr-CA')}</TableCell>
                        <TableCell>
                        <Badge variant={request.status === 'completed' ? 'default' : 'secondary'}
                        className={
                            request.status === 'completed' ? 'bg-green-500' : 
                            request.status === 'in-progress' ? 'bg-blue-500' : ''
                        }
                        >
                            {request.status === 'submitted' && 'Soumise'}
                            {request.status === 'in-progress' && 'En cours'}
                            {request.status === 'completed' && 'Terminée'}
                        </Badge>
                        </TableCell>
                    </TableRow>
                    ))}
                </TableBody>
                </Table>
             ) : (
                <p className="text-sm text-muted-foreground text-center py-4">Aucune demande récente.</p>
             )}
            <Button variant="link" asChild className="p-0 mt-4">
              <Link href="/student/maintenance">
                Voir toutes les demandes <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle className="text-2xl">Actions Rapides</CardTitle>
            <CardDescription>Accédez rapidement aux fonctionnalités essentielles.</CardDescription>
          </CardHeader>
          <CardContent className="flex-grow flex flex-col justify-center gap-4">
             <Button asChild size="lg">
              <Link href="/student/maintenance#new-request">
                <Wrench className="mr-2 h-4 w-4"/> Signaler un problème
              </Link>
            </Button>
            <Button asChild variant="secondary" size="lg">
              <Link href="/student/dorms">
                <Building className="mr-2 h-4 w-4"/> Consulter les bâtiments
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>

    </div>
  );
}
