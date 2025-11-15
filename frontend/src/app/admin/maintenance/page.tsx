'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { type MaintenanceRequest, type User } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Eye, Wrench, Loader2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { mockMaintenanceRequests, mockUsers } from '@/lib/mock-data';
import { debug } from '@/lib/logger';


export default function AdminMaintenancePage() {
  const { toast } = useToast();
  const [requests, setRequests] = useState<MaintenanceRequest[]>(mockMaintenanceRequests);
  const [students] = useState<User[]>(mockUsers);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const handleStatusChange = async (requestId: string, newStatus: 'submitted' | 'in-progress' | 'completed') => {
    setUpdatingId(requestId);
    // TODO: Connect to your backend API to update the request status
    // Example: await fetch(`/api/maintenance/${requestId}`, { method: 'PATCH', body: JSON.stringify({ status: newStatus }) });
    debug('Updating request status:', requestId, newStatus);
    await new Promise(resolve => setTimeout(resolve, 500));

    setRequests(prev => prev.map(req => req.id === requestId ? { ...req, status: newStatus } : req));
    setUpdatingId(null);
    toast({ title: 'Statut de la requête mis à jour.' });
  };
  
  const getStatusColor = (status: 'submitted' | 'in-progress' | 'completed') => {
    switch (status) {
      case 'submitted':
        return 'bg-yellow-100 border-yellow-300 text-yellow-800';
      case 'in-progress':
        return 'bg-blue-100 border-blue-300 text-blue-800';
      case 'completed':
        return 'bg-green-100 border-green-300 text-green-800';
      default:
        return 'bg-gray-100 border-gray-300';
    }
  };
  
  const getStudentName = useMemo(() => {
    const studentMap = new Map(students.map(s => [s.id, s.name]));
    return (studentId: string) => studentMap.get(studentId) || 'N/A';
  }, [students]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-2xl font-bold">Suivi des Maintenances</CardTitle>
        <CardDescription>
          Traiter les requêtes de maintenance envoyées par les étudiants.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {requests && requests.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Étudiant</TableHead>
                <TableHead>Bâtiment</TableHead>
                <TableHead>Chambre</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Image</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="w-[180px]">Statut</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {requests.map((request) => (
                <TableRow key={request.id}>
                  <TableCell>{getStudentName(request.studentId)}</TableCell>
                  <TableCell>{request.dormName}</TableCell>
                  <TableCell>{request.roomNumber}</TableCell>
                  <TableCell className="max-w-xs truncate">{request.description}</TableCell>
                  <TableCell>
                    {request.imageUrl ? (
                      <Button variant="ghost" size="icon" asChild>
                        <a href={request.imageUrl} target="_blank" rel="noopener noreferrer" title="Voir l'image">
                          <Eye className="h-4 w-4" />
                        </a>
                      </Button>
                    ) : (
                      '-'
                    )}
                  </TableCell>
                  <TableCell>{new Date(request.createdAt).toLocaleDateString('fr-CA')}</TableCell>
                  <TableCell>
                    {updatingId === request.id ? <Loader2 className='h-4 w-4 animate-spin' /> : (
                      <Select
                        value={request.status}
                        onValueChange={(value: 'submitted' | 'in-progress' | 'completed') => handleStatusChange(request.id, value)}
                      >
                        <SelectTrigger className={getStatusColor(request.status)}>
                          <SelectValue placeholder="Changer le statut" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="submitted">Soumise</SelectItem>
                          <SelectItem value="in-progress">En cours</SelectItem>
                          <SelectItem value="completed">Terminée</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <div className="text-center py-10 text-muted-foreground">
            <Wrench className="mx-auto h-12 w-12" />
            <h3 className="mt-4 text-lg font-semibold">Aucune demande de maintenance</h3>
            <p className="mt-2 text-sm">Les nouvelles demandes apparaîtront ici.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
