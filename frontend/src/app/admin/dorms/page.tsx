'use client';

import { useState, type ChangeEvent } from 'react';
import dynamic from 'next/dynamic';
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
import { type Dorm } from '@/lib/types';
import { Edit, PlusCircle, Trash2, Building, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { mockDorms } from '@/lib/mock-data';
import { debug } from '@/lib/logger';

const Dialog = dynamic(() => import('@/components/ui/dialog').then(mod => mod.Dialog), { ssr: false });
const DialogContent = dynamic(() => import('@/components/ui/dialog').then(mod => mod.DialogContent), { ssr: false });
const DialogHeader = dynamic(() => import('@/components/ui/dialog').then(mod => mod.DialogHeader), { ssr: false });
const DialogTitle = dynamic(() => import('@/components/ui/dialog').then(mod => mod.DialogTitle), { ssr: false });
const DialogTrigger = dynamic(() => import('@/components/ui/dialog').then(mod => mod.DialogTrigger), { ssr: false });
const DialogFooter = dynamic(() => import('@/components/ui/dialog').then(mod => mod.DialogFooter), { ssr: false });
const DialogClose = dynamic(() => import('@/components/ui/dialog').then(mod => mod.DialogClose), { ssr: false });

const AlertDialog = dynamic(() => import('@/components/ui/alert-dialog').then(mod => mod.AlertDialog), { ssr: false });
const AlertDialogAction = dynamic(() => import('@/components/ui/alert-dialog').then(mod => mod.AlertDialogAction), { ssr: false });
const AlertDialogCancel = dynamic(() => import('@/components/ui/alert-dialog').then(mod => mod.AlertDialogCancel), { ssr: false });
const AlertDialogContent = dynamic(() => import('@/components/ui/alert-dialog').then(mod => mod.AlertDialogContent), { ssr: false });
const AlertDialogDescription = dynamic(() => import('@/components/ui/alert-dialog').then(mod => mod.AlertDialogDescription), { ssr: false });
const AlertDialogFooter = dynamic(() => import('@/components/ui/alert-dialog').then(mod => mod.AlertDialogFooter), { ssr: false });
const AlertDialogHeader = dynamic(() => import('@/components/ui/alert-dialog').then(mod => mod.AlertDialogHeader), { ssr: false });
const AlertDialogTitle = dynamic(() => import('@/components/ui/alert-dialog').then(mod => mod.AlertDialogTitle), { ssr: false });
const AlertDialogTrigger = dynamic(() => import('@/components/ui/alert-dialog').then(mod => mod.AlertDialogTrigger), { ssr: false });

function DormForm({ dorm, onSave, isNew, isSaving, closeDialog }: { dorm?: Dorm, onSave: (dormData: Partial<Dorm>, imageFile?: string) => void, isNew?: boolean, isSaving: boolean, closeDialog: () => void }) {
  const [editedDorm, setEditedDorm] = useState<Partial<Dorm>>(dorm || {
    name: '',
    description: '',
    numberOfRooms: 0,
    satisfactionRate: 0,
    maintenanceScore: 0,
    imageUrl: '',
  });
  const [imagePreview, setImagePreview] = useState<string | null>(dorm?.imageUrl || null);
  const { toast } = useToast();

  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = () => {
    if (!editedDorm.name || !editedDorm.description) {
      toast({
        title: 'Champs manquants',
        description: 'Veuillez remplir au moins le nom et la description.',
        variant: 'destructive',
      });
      return;
    }
    const finalData = {
        ...editedDorm,
        satisfactionRate: editedDorm.satisfactionRate || 0,
        maintenanceScore: editedDorm.maintenanceScore || 0,
        numberOfRooms: editedDorm.numberOfRooms || 0,
    }
    onSave(finalData, imagePreview && imagePreview !== dorm?.imageUrl ? imagePreview : editedDorm.imageUrl);
  };

  return (
    <>
      <div className="grid gap-4 py-4">
        <div className="grid grid-cols-4 items-center gap-4">
          <Label htmlFor="name" className="text-right">Nom</Label>
          <Input id="name" value={editedDorm.name} onChange={(e) => setEditedDorm({...editedDorm, name: e.target.value})} className="col-span-3" disabled={isSaving} />
        </div>
        <div className="grid grid-cols-4 items-center gap-4">
          <Label htmlFor="description" className="text-right">Description</Label>
          <Textarea id="description" value={editedDorm.description} onChange={(e) => setEditedDorm({...editedDorm, description: e.target.value})} className="col-span-3" disabled={isSaving} />
        </div>
        <div className="grid grid-cols-4 items-center gap-4">
          <Label htmlFor="image" className="text-right">Image</Label>
          <div className="col-span-3">
            <Input id="image" type="file" accept="image/*" onChange={handleImageChange} className="col-span-3 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20" disabled={isSaving} />
            {imagePreview && (
              <div className="mt-4 relative aspect-video w-full">
                <Image src={imagePreview} alt="Aperçu" fill className="rounded-lg object-cover" />
              </div>
            )}
          </div>
        </div>
        <div className="grid grid-cols-4 items-center gap-4">
          <Label htmlFor="rooms" className="text-right">Chambres</Label>
          <Input id="rooms" type="number" value={editedDorm.numberOfRooms || ''} onChange={(e) => setEditedDorm({...editedDorm, numberOfRooms: Number(e.target.value)})} className="col-span-3" disabled={isSaving} />
        </div>
        <div className="grid grid-cols-4 items-center gap-4">
          <Label htmlFor="satisfaction" className="text-right">Satisfaction (%)</Label>
          <Input id="satisfaction" type="number" value={editedDorm.satisfactionRate || ''} onChange={(e) => setEditedDorm({...editedDorm, satisfactionRate: Number(e.target.value)})} className="col-span-3" disabled={isSaving} />
        </div>
        <div className="grid grid-cols-4 items-center gap-4">
          <Label htmlFor="maintenance" className="text-right">Score Maintenance</Label>
          <Input id="maintenance" type="number" value={editedDorm.maintenanceScore || ''} onChange={(e) => setEditedDorm({...editedDorm, maintenanceScore: Number(e.target.value)})} className="col-span-3" disabled={isSaving} />
        </div>
      </div>
      <DialogFooter>
        <DialogClose asChild><Button variant="outline" disabled={isSaving}>Annuler</Button></DialogClose>
        <Button type="button" onClick={handleSave} disabled={isSaving}>
            {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Sauvegarder
        </Button>
      </DialogFooter>
    </>
  );
}

function EditDormDialog({ dorm, onDormUpdate }: { dorm: Dorm, onDormUpdate: (dormId: string, dormData: Partial<Dorm>, imageFile?: string) => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async (dormData: Partial<Dorm>, imageFile?: string) => {
    setIsSaving(true);
    await onDormUpdate(dorm.id, dormData, imageFile);
    setIsSaving(false);
    setOpen(false);
  };
  
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Edit className="mr-2 h-4 w-4" />
          Modifier
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="font-headline">Modifier le bâtiment</DialogTitle>
        </DialogHeader>
        <DormForm dorm={dorm} onSave={handleSave} isSaving={isSaving} closeDialog={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function AddDormDialog({ onDormAdd }: { onDormAdd: (dormData: Partial<Dorm>, imageFile?: string) => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async (dormData: Partial<Dorm>, imageFile?: string) => {
    setIsSaving(true);
    await onDormAdd(dormData, imageFile);
    setIsSaving(false);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          Ajouter un bâtiment
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="font-headline">Nouveau bâtiment</DialogTitle>
        </DialogHeader>
        <DormForm onSave={handleSave} isNew={true} isSaving={isSaving} closeDialog={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

export default function AdminDormsPage() {
  const { toast } = useToast();
  const [dorms, setDorms] = useState<Dorm[]>(mockDorms);

  const handleDormAdd = async (dormData: Partial<Dorm>, imageFile?: string) => {
    // TODO: Connect to your backend API here
    debug('Adding new dorm:', dormData);

    const newDorm: Dorm = {
      id: `dorm-${Date.now()}`,
      name: dormData.name || 'Nouveau Bâtiment',
      description: dormData.description || '',
      numberOfRooms: dormData.numberOfRooms || 0,
      satisfactionRate: dormData.satisfactionRate || 0,
      maintenanceScore: dormData.maintenanceScore || 0,
      imageUrl: imageFile || '' ,
    };
    
    await new Promise(resolve => setTimeout(resolve, 500)); // Simulate API delay

    setDorms(prev => [...prev, newDorm]);
    toast({ title: "Bâtiment ajouté", description: `${newDorm.name} a été créé.` });
  };

  const handleDormUpdate = async (dormId: string, dormData: Partial<Dorm>, imageFile?: string) => {
    // TODO: Connect to your backend API here
    debug('Updating dorm:', dormId, dormData);
    
    await new Promise(resolve => setTimeout(resolve, 500)); // Simulate API delay
    
    setDorms(prev => prev.map(d => {
      if (d.id === dormId) {
        return { ...d, ...dormData, imageUrl: imageFile || d.imageUrl };
      }
      return d;
    }));
    toast({ title: "Bâtiment mis à jour", description: `Les informations pour ${dormData.name} ont été sauvegardées.` });
  };

  const handleDormDelete = async (dormId: string) => {
    // TODO: Connect to your backend API here
    debug('Deleting dorm:', dormId);
    
    await new Promise(resolve => setTimeout(resolve, 500)); // Simulate API delay

    setDorms(prev => prev.filter(d => d.id !== dormId));
    toast({ title: "Bâtiment supprimé", variant: 'destructive'});
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="font-headline text-3xl font-bold">Gestion des Bâtiments</h1>
          <p className="text-muted-foreground">
            Ajouter, modifier ou supprimer les informations des résidences étudiantes.
          </p>
        </div>
        <AddDormDialog onDormAdd={handleDormAdd} />
      </div>
      {dorms && dorms.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2">
          {dorms.map((dorm) => {
            return (
              <Card key={dorm.id}>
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
                  <CardTitle className="font-headline">{dorm.name}</CardTitle>
                  <CardDescription>{dorm.description}</CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-3 gap-4">
                  <div className="flex flex-col">
                    <span className="text-sm text-muted-foreground">Chambres</span>
                    <span className="text-lg font-bold">{dorm.numberOfRooms}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-sm text-muted-foreground">Satisfaction</span>
                    <span className="text-lg font-bold">{dorm.satisfactionRate}%</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-sm text-muted-foreground">Score Maintenance</span>
                    <span className="text-lg font-bold">{dorm.maintenanceScore}/100</span>
                  </div>
                </CardContent>
                <CardFooter className="flex justify-between">
                  <EditDormDialog dorm={dorm} onDormUpdate={handleDormUpdate} />
                   <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="destructive" size="sm">
                        <Trash2 className="mr-2 h-4 w-4" />
                        Supprimer
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Êtes-vous sûr?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Cette action est irréversible. Le bâtiment "{dorm.name}" sera définitivement supprimé.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Annuler</AlertDialogCancel>
                        <AlertDialogAction onClick={() => handleDormDelete(dorm.id)}>
                          Supprimer
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <CardContent className="p-10">
            <div className="text-center text-muted-foreground flex flex-col items-center gap-4">
                <Building className="h-12 w-12" />
                <h3 className="font-semibold text-lg">Aucun bâtiment trouvé</h3>
                <p className="text-sm">Commencez par ajouter un nouveau bâtiment pour gérer vos résidences.</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
