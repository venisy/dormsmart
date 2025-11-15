'use client';

import { useState, type FormEvent, type ChangeEvent, useMemo } from 'react';
import Image from 'next/image';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { type MaintenanceRequest, type User, type Dorm } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { Wrench, Eye, Loader2, File, X } from 'lucide-react';
import { mockDorms, mockMaintenanceRequests, mockUsers } from '@/lib/mock-data';
import { debug } from '@/lib/logger';

export default function StudentMaintenancePage() {
  const { toast } = useToast();
  // In a real app, this user would come from a session or global state
  const [currentUser] = useState<User | undefined>(mockUsers.find(u => u.role === 'student' && u.status === 'active'));
  const [dorms] = useState<Dorm[]>(mockDorms);
  const [allRequests, setAllRequests] = useState<MaintenanceRequest[]>(mockMaintenanceRequests);
  const [allStudents] = useState<User[]>(mockUsers);
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);

  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    } else {
        setImageFile(null);
        setImagePreview(null);
    }
  };

  const clearImage = () => {
      setImageFile(null);
      setImagePreview(null);
      // Also reset the file input value
      const fileInput = document.getElementById('image') as HTMLInputElement;
      if(fileInput) fileInput.value = '';
  }


  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!currentUser) {
        toast({ title: "Action impossible", description: "Vous devez être 'connecté' pour soumettre une demande.", variant: "destructive" });
        return;
    }
    setIsSubmitting(true);
    const formData = new FormData(event.currentTarget);
    const dormName = formData.get('dorm') as string;
    const roomNumber = formData.get('room') as string;
    const description = formData.get('description') as string;

    const newRequest: MaintenanceRequest = {
        id: `req-${Date.now()}`,
        studentId: currentUser.id,
        dormName,
        roomNumber,
        description,
        status: 'submitted' as const,
        createdAt: new Date().toISOString(),
        imageUrl: imagePreview || undefined,
    };
    
    // TODO: Connect to your backend API to submit the request
    // Example: const response = await fetch('/api/maintenance', { method: 'POST', body: JSON.stringify(newRequest) });
    debug("Submitting new maintenance request:", newRequest);
    await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate API delay

    setAllRequests(prev => [newRequest, ...prev]);

    toast({
      title: 'Requête envoyée!',
      description: 'Votre demande de maintenance a bien été enregistrée.',
    });

    (event.target as HTMLFormElement).reset();
    clearImage();
    setIsSubmitting(false);
  };

  const getStatusBadge = (status: 'submitted' | 'in-progress' | 'completed') => {
    switch (status) {
      case 'submitted':
        return <Badge variant="secondary" className="bg-yellow-400 hover:bg-yellow-500 text-black">Soumise</Badge>;
      case 'in-progress':
        return <Badge variant="secondary" className="bg-blue-400 hover:bg-blue-500 text-white">En cours</Badge>;
      case 'completed':
        return <Badge className="bg-green-500 hover:bg-green-600">Terminée</Badge>;
    }
  };
  
  const getStudentName = useMemo(() => {
    const studentMap = new Map(allStudents.map(s => [s.id, s.name]));
    return (studentId: string) => studentMap.get(studentId) || 'Inconnu';
  }, [allStudents]);

  const userDormName = useMemo(() => {
      if (!dorms || !currentUser?.dormId) return '';
      return dorms.find(d => d.id === currentUser.dormId)?.name || '';
  }, [dorms, currentUser?.dormId]);

  return (
    <div className="grid gap-8 lg:grid-cols-5">
      <div className="lg:col-span-2">
        <Card id="new-request">
          <CardHeader>
            <CardTitle className="text-2xl font-bold">Signaler un Problème</CardTitle>
            <CardDescription>
              Décrivez le problème rencontré dans votre logement. Votre demande sera visible par les autres résidents.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="grid gap-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                    <Label htmlFor="dorm">Bâtiment</Label>
                    <Select name="dorm" required defaultValue={userDormName} disabled>
                    <SelectTrigger id="dorm" className="cursor-not-allowed">
                        <SelectValue placeholder="Sélectionnez un bâtiment" />
                    </SelectTrigger>
                    <SelectContent>
                        {dorms?.map(dorm => (
                            <SelectItem key={dorm.id} value={dorm.name}>{dorm.name}</SelectItem>
                        ))}
                    </SelectContent>
                    </Select>
                </div>
                 <div className="grid gap-2">
                    <Label htmlFor="room">Chambre</Label>
                    <Input id="room" name="room" required defaultValue={currentUser?.roomNumber} disabled className="cursor-not-allowed"/>
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="description">Description du problème</Label>
                <Textarea
                  id="description"
                  name="description"
                  placeholder="Ex: Le robinet de la salle de bain fuit."
                  required
                  disabled={isSubmitting}
                  rows={4}
                />
              </div>
               <div className="grid gap-2">
                <Label htmlFor="image">Photo du problème (optionnel)</Label>
                 <Input id="image" type="file" accept="image/*" onChange={handleImageChange} className="hidden" disabled={isSubmitting} />
                  {imageFile ? (
                    <div className="flex items-center justify-between p-2 border rounded-md bg-muted/50">
                        <div className="flex items-center gap-2">
                            <File className="h-5 w-5 text-muted-foreground" />
                            <span className="text-sm font-medium truncate">{imageFile.name}</span>
                        </div>
                        <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={clearImage}>
                            <X className="h-4 w-4" />
                        </Button>
                    </div>
                  ) : (
                    <Button type="button" variant="outline" onClick={() => document.getElementById('image')?.click()} disabled={isSubmitting}>
                        Télécharger une image
                    </Button>
                  )}
                {imagePreview && (
                  <div className="mt-2 relative aspect-video w-full">
                    <Image src={imagePreview} alt="Aperçu du problème" fill className="rounded-md object-cover" />
                  </div>
                )}
              </div>
              <Button type="submit" className="w-full" disabled={!currentUser || isSubmitting}>
                {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Wrench className="mr-2 h-4 w-4"/>}
                {isSubmitting ? 'Envoi en cours...' : 'Envoyer la demande'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <div className="lg:col-span-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl font-bold">Tableau de Maintenance Général</CardTitle>
            <CardDescription>
              Suivez le statut de toutes les requêtes de maintenance dans les résidences.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {allRequests && allRequests.length > 0 ? (
                <Table>
                <TableHeader>
                    <TableRow>
                    <TableHead>Demandeur</TableHead>
                    <TableHead>Lieu</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Image</TableHead>
                    <TableHead className="text-right">Statut</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {allRequests.map((request) => (
                    <TableRow key={request.id}>
                        <TableCell>
                          {getStudentName(request.studentId)}
                        </TableCell>
                        <TableCell>
                           {request.dormName} - {request.roomNumber}
                        </TableCell>
                        <TableCell className="max-w-[150px] truncate">
                          {request.description}
                        </TableCell>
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
                        <TableCell className="text-right">
                        {getStatusBadge(request.status)}
                        </TableCell>
                    </TableRow>
                    ))}
                </TableBody>
                </Table>
            ) : (
                 <div className="text-center py-10 text-muted-foreground flex flex-col items-center gap-4">
                    <Wrench className="mx-auto h-12 w-12" />
                    <h3 className="mt-4 text-lg font-semibold">Aucune demande de maintenance</h3>
                    <p className="mt-2 text-sm">Les nouvelles demandes apparaîtront ici.</p>
                </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
