'use client';

import Image from 'next/image';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { type Dorm, type User } from '@/lib/types';
import { CheckCircle, Zap, Star, Heart, Building, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useState } from 'react';
import { mockDorms, mockUsers } from '@/lib/mock-data';
import { debug } from '@/lib/logger';


export default function StudentDormsPage() {
  const { toast } = useToast();
  const [dorms] = useState<Dorm[]>(mockDorms);
  const [currentUser, setCurrentUser] = useState<User | undefined>(mockUsers.find(u => u.role === 'student' && u.status === 'active'));
  const [isSubmitting, setIsSubmitting] = useState<string | null>(null);

  const handleChoice = async (dormId: string) => {
    if (!currentUser) {
        toast({ title: "Action impossible", description: "Utilisateur non trouvé.", variant: "destructive"});
        return;
    }
    setIsSubmitting(dormId);

    // TODO: Connect to your backend API to save the user's choice
    // Example: await fetch(`/api/users/${currentUser.id}/dorm-choice`, { method: 'POST', body: JSON.stringify({ dormId }) });
    debug(`User ${currentUser.id} is interested in dorm ${dormId}`);
    await new Promise(resolve => setTimeout(resolve, 500)); // Simulate API delay

    // Optimistically update the local state for demonstration
    setCurrentUser(prev => prev ? { ...prev, interestedDormId: dormId } : undefined);
            
    const chosenDorm = dorms?.find(d => d.id === dormId);
    toast({
        title: 'Choix enregistré!',
        description: `Votre intérêt pour la résidence ${chosenDorm?.name} a été noté. L'administration vous contactera.`,
    });

    setIsSubmitting(null);
  };

  if (!currentUser) {
      return (
         <div className="flex justify-center items-center h-full">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="ml-4">Chargement...</p>
        </div>
      );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Choisir une Résidence</h1>
        <p className="text-muted-foreground">
          Consultez les informations sur nos internats et trouvez celui qui vous convient.
        </p>
      </div>
       {dorms && dorms.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2">
            {dorms.map((dorm) => {
              const isInterested = currentUser?.interestedDormId === dorm.id;
              const isAssigned = currentUser?.dormId === dorm.id;
              const hasAlreadyChosen = !!currentUser?.interestedDormId && !isInterested;
              const isDisabled = isAssigned || hasAlreadyChosen || isSubmitting === dorm.id;

              return (
                <Card key={dorm.id} className="flex flex-col">
                  <CardHeader>
                    {dorm.imageUrl && (
                      <div className="relative aspect-video w-full mb-4">
                        <Image
                          src={dorm.imageUrl}
                          alt={dorm.name}
                          fill
                          className="rounded-lg object-cover"
                        />
                      </div>
                    )}
                    <CardTitle>{dorm.name}</CardTitle>
                    <CardDescription>{dorm.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="flex-grow">
                    <ul className="space-y-2 text-sm text-muted-foreground">
                      <li className="flex items-center gap-2">
                        <Star className="h-4 w-4 text-primary" />
                        <span>Taux de satisfaction de <strong>{dorm.satisfactionRate}%</strong></span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Heart className="h-4 w-4 text-primary" />
                        <span>Score de maintenance de <strong>{dorm.maintenanceScore}/100</strong></span>
                      </li>
                       <li className="flex items-center gap-2">
                        <Zap className="h-4 w-4 text-primary" />
                        <span><strong>{dorm.numberOfRooms}</strong> chambres</span>
                      </li>
                    </ul>
                  </CardContent>
                  <CardFooter>
                    <Button 
                      className="w-full" 
                      onClick={() => handleChoice(dorm.id)}
                      disabled={isDisabled}
                    >
                      {isSubmitting === dorm.id ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : isAssigned || isInterested ? <CheckCircle className="mr-2 h-4 w-4" /> : <Heart className="mr-2 h-4 w-4" />}
                       {isInterested ? 'Choix en attente' : 
                       isAssigned ? 'Vous êtes affecté ici' :
                       hasAlreadyChosen ? 'Vous avez déjà choisi' :
                       isSubmitting === dorm.id ? 'Envoi...' : `Choisir ${dorm.name}`}
                    </Button>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
      ) : (
        <Card>
          <CardContent className="p-6">
            <div className="text-center text-muted-foreground py-10">
                <Building className="mx-auto h-12 w-12" />
                <h3 className="mt-4 text-lg font-semibold">Aucune résidence disponible</h3>
                <p className="mt-2 text-sm">Les bâtiments disponibles seront affichés ici.</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
