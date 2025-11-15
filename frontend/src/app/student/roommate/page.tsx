'use client';

import { useState, useMemo, memo, type FormEvent } from 'react';
import dynamic from 'next/dynamic';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Calendar } from '@/components/ui/calendar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Label } from '@/components/ui/label';
import {
  PlusCircle,
  Trash2,
  Calendar as CalendarIcon,
  Ticket,
  ShoppingCart,
  Users,
  Loader2,
} from 'lucide-react';
import { mockUsers, mockBills, mockEvents, mockGroceryItems, mockRoommateGroups } from '@/lib/mock-data';
import type { User as UserType, Bill, Event, GroceryItem, RoommateGroup } from '@/lib/types';


const Dialog = dynamic(() => import('@/components/ui/dialog').then(mod => mod.Dialog), { ssr: false });
const DialogContent = dynamic(() => import('@/components/ui/dialog').then(mod => mod.DialogContent), { ssr: false });
const DialogHeader = dynamic(() => import('@/components/ui/dialog').then(mod => mod.DialogHeader), { ssr: false });
const DialogTitle = dynamic(() => import('@/components/ui/dialog').then(mod => mod.DialogTitle), { ssr: false });
const DialogTrigger = dynamic(() => import('@/components/ui/dialog').then(mod => mod.DialogTrigger), { ssr: false });
const DialogFooter = dynamic(() => import('@/components/ui/dialog').then(mod => mod.DialogFooter), { ssr: false });
const DialogClose = dynamic(() => import('@/components/ui/dialog').then(mod => mod.DialogClose), { ssr: false });

const Popover = dynamic(() => import('@/components/ui/popover').then(mod => mod.Popover), { ssr: false });
const PopoverContent = dynamic(() => import('@/components/ui/popover').then(mod => mod.PopoverContent), { ssr: false });
const PopoverTrigger = dynamic(() => import('@/components/ui/popover').then(mod => mod.PopoverTrigger), { ssr: false });
import { format } from 'date-fns';
import { cn } from '@/lib/utils';


const getInitials = (name: string) => {
  if (!name) return '';
  return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
};

const AddBillDialog = memo(({ group, roommates, onAddBill }: { group: RoommateGroup, roommates: UserType[], onAddBill: (bill: Omit<Bill, 'id'>) => Promise<void> }) => {
  const [open, setOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const { toast } = useToast();

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!title || !amount || parseFloat(amount) <= 0) {
      toast({ title: "Champs invalides", description: "Veuillez remplir un titre et un montant valide.", variant: "destructive"});
      return;
    }
    setIsSaving(true);
    
    const totalAmount = parseFloat(amount);
    const amountPerPerson = totalAmount / roommates.length;

    const newBill: Omit<Bill, 'id'> = {
      groupId: group.id,
      title,
      amount: totalAmount,
      payerId: roommates[0].id, // Assume first roommate pays for simplicity
      participants: roommates.map(r => ({
        userId: r.id,
        amount: amountPerPerson,
        isPaid: r.id === roommates[0].id,
      })),
      createdAt: new Date().toISOString(),
    };

    await onAddBill(newBill);
    
    setIsSaving(false);
    setOpen(false);
    setTitle('');
    setAmount('');
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="ml-4"><PlusCircle className="mr-2 h-4 w-4" /> Ajouter une facture</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nouvelle Dépense Partagée</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSave}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="bill-title">Titre de la dépense</Label>
              <Input id="bill-title" value={title} onChange={e => setTitle(e.target.value)} placeholder="Ex: Courses de la semaine" disabled={isSaving}/>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="bill-amount">Montant total (MAD)</Label>
              <Input id="bill-amount" type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="250" disabled={isSaving}/>
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild><Button variant="outline" disabled={isSaving}>Annuler</Button></DialogClose>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Ajouter"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
});
AddBillDialog.displayName = 'AddBillDialog';

const AddEventDialog = memo(({ group, onAddEvent }: { group: RoommateGroup, onAddEvent: (event: Omit<Event, 'id'>) => Promise<void> }) => {
  const [open, setOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState<Date | undefined>();
  const { toast } = useToast();

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!title || !date) {
      toast({ title: "Champs invalides", description: "Veuillez remplir un titre et une date.", variant: "destructive"});
      return;
    }
    setIsSaving(true);
    
    const newEvent: Omit<Event, 'id'> = {
      groupId: group.id,
      title,
      date: date.toISOString(),
      createdBy: 'You', // In real app, get current user name
    };

    await onAddEvent(newEvent);
    
    setIsSaving(false);
    setOpen(false);
    setTitle('');
    setDate(undefined);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
         <Button className="w-full"><PlusCircle className="mr-2 h-4 w-4" /> Ajouter un événement</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nouvel Événement</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSave}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="event-title">Titre de l'événement</Label>
              <Input id="event-title" value={title} onChange={e => setTitle(e.target.value)} placeholder="Ex: Soirée film" disabled={isSaving}/>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="event-date">Date de l'événement</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant={"outline"}
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !date && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {date ? format(date, "PPP") : <span>Choisissez une date</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={date}
                    onSelect={setDate}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild><Button variant="outline" disabled={isSaving}>Annuler</Button></DialogClose>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Ajouter"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
});
AddEventDialog.displayName = 'AddEventDialog';

export default function RoommatePage() {
  const { toast } = useToast();
  // Simulate getting the logged-in user and their roommate group
  const [currentUser] = useState<UserType | undefined>(mockUsers.find(u => u.id === 'student-1-active'));
  const [group, setGroup] = useState<RoommateGroup | undefined>(
    mockRoommateGroups.find(g => g.memberIds.includes(currentUser?.id || ''))
  );

  const roommates = useMemo(() => {
    if (!group) return [];
    return mockUsers.filter(u => group.memberIds.includes(u.id));
  }, [group]);

  const [bills, setBills] = useState<Bill[]>(mockBills.filter(b => b.groupId === group?.id));
  const [events, setEvents] = useState<Event[]>(mockEvents.filter(e => e.groupId === group?.id));
  const [groceries, setGroceries] = useState<GroceryItem[]>(mockGroceryItems.filter(g => g.groupId === group?.id));
  
  const [newGroceryItem, setNewGroceryItem] = useState('');

  const handleAddGrocery = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroceryItem.trim() || !group) return;
    
    const newItem: GroceryItem = {
      id: `g-${Date.now()}`,
      groupId: group.id,
      name: newGroceryItem,
      isBought: false,
    };
    // TODO: Connect to your backend to add the grocery item
    setGroceries(prev => [...prev, newItem]);
    setNewGroceryItem('');
    toast({ title: 'Article ajouté à la liste d\'épicerie.' });
  };
  
  const handleAddBill = async (billData: Omit<Bill, 'id'>) => {
      const newBill: Bill = {
          id: `bill-${Date.now()}`,
          ...billData
      }
      // TODO: API call
      await new Promise(resolve => setTimeout(resolve, 500));
      setBills(prev => [newBill, ...prev]);
      toast({ title: "Facture ajoutée", description: "La nouvelle dépense a été partagée."});
  }

  const handleDeleteBill = (billId: string) => {
    // TODO: API call
    setBills(prev => prev.filter(bill => bill.id !== billId));
    toast({ title: 'Facture supprimée' });
  };

  const handleDeleteGrocery = (itemId: string) => {
    // TODO: API call
    setGroceries(prev => prev.filter(item => item.id !== itemId));
    toast({ title: 'Article supprimé' });
  };

  const handleAddEvent = async (eventData: Omit<Event, 'id'>) => {
      const newEvent: Event = {
          id: `event-${Date.now()}`,
          ...eventData
      }
      // TODO: API call
      await new Promise(resolve => setTimeout(resolve, 500));
      setEvents(prev => [newEvent, ...prev].sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime()));
      toast({ title: "Événement ajouté", description: `"${newEvent.title}" a été ajouté au calendrier.`});
  };

  const handleDeleteEvent = (eventId: string) => {
      // TODO: API call
      setEvents(prev => prev.filter(event => event.id !== eventId));
      toast({ title: 'Événement supprimé' });
  };

  const handleToggleGrocery = (itemId: string) => {
    // TODO: API call
    setGroceries(prev => prev.map(item => {
      if (item.id === itemId) {
        return { ...item, isBought: !item.isBought, buyerId: !item.isBought ? currentUser?.id : undefined };
      }
      return item;
    }));
  };
  
  const handlePayBillPart = (billId: string, userId: string) => {
      // TODO: API call
      setBills(prev => prev.map(bill => {
          if (bill.id === billId) {
              const updatedParticipants = bill.participants.map(p => {
                  if (p.userId === userId) {
                      return { ...p, isPaid: true };
                  }
                  return p;
              });
              return { ...bill, participants: updatedParticipants };
          }
          return bill;
      }))
      toast({ title: 'Paiement enregistré!', description: 'Votre part de la facture a été marquée comme payée.'});
  }

  const getPayerName = (payerId: string) => roommates.find(r => r.id === payerId)?.name || 'Inconnu';


  if (!currentUser || !group) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Espace Coloc</CardTitle>
        </CardHeader>
        <CardContent className="text-center text-muted-foreground py-10">
          <Users className="mx-auto h-12 w-12" />
          <h3 className="mt-4 text-lg font-semibold">Aucun groupe de colocation trouvé</h3>
          <p className="mt-2 text-sm">Cette fonctionnalité est disponible lorsque vous êtes dans une chambre partagée.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">Colocation - Chambre {group.roomNumber}</h1>
          <p className="text-muted-foreground">Organisez votre vie en communauté avec vos colocataires.</p>
        </div>
        <div className="flex -space-x-2 overflow-hidden">
          {roommates.map(r => (
            <Avatar key={r.id} className="inline-block h-10 w-10 rounded-full ring-2 ring-background">
              <AvatarImage src={r.photoUrl} />
              <AvatarFallback>{getInitials(r.name)}</AvatarFallback>
            </Avatar>
          ))}
        </div>
      </div>

      <Tabs defaultValue="bills">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="bills"><Ticket className="mr-2 h-4 w-4" /> Dépenses</TabsTrigger>
          <TabsTrigger value="calendar"><CalendarIcon className="mr-2 h-4 w-4" /> Calendrier</TabsTrigger>
          <TabsTrigger value="groceries"><ShoppingCart className="mr-2 h-4 w-4" /> Épicerie</TabsTrigger>
        </TabsList>
        
        <TabsContent value="bills">
          <Card>
            <CardHeader>
              <CardTitle>Partage des Dépenses</CardTitle>
              <CardDescription className="flex items-center">
                Suivez et divisez les factures communes.
                <AddBillDialog group={group} roommates={roommates} onAddBill={handleAddBill} />
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {bills.length > 0 ? bills.map(bill => {
                const totalPaid = bill.participants.filter(p => p.isPaid).reduce((sum, p) => sum + p.amount, 0);
                const progress = (totalPaid / bill.amount) * 100;
                return (
                  <Card key={bill.id} className="group">
                    <CardHeader>
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-lg">{bill.title}</CardTitle>
                          <CardDescription>Payé par {getPayerName(bill.payerId)} le {new Date(bill.createdAt).toLocaleDateString('fr-CA')}</CardDescription>
                        </div>
                        <div className="text-right flex items-center gap-2">
                           <div>
                             <p className="text-xl font-bold">{bill.amount} MAD</p>
                             <p className="text-xs text-muted-foreground">Total</p>
                           </div>
                           <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100" onClick={() => handleDeleteBill(bill.id)}>
                             <Trash2 className="h-4 w-4 text-destructive" />
                           </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <Progress value={progress} className="mb-2 h-2"/>
                      <div className="flex justify-between items-center text-sm text-muted-foreground mb-4">
                          <span>{totalPaid.toFixed(2)} MAD payés sur {bill.amount.toFixed(2)} MAD</span>
                          <span>{Math.round(progress)}%</span>
                      </div>
                      <div className="space-y-2">
                        {bill.participants.map(p => {
                          const participant = roommates.find(r => r.id === p.userId);
                          const isCurrentUser = p.userId === currentUser.id;
                          const canPay = isCurrentUser && !p.isPaid;

                          return (
                            <div key={p.userId} className="flex items-center justify-between p-2 rounded-md bg-muted/50">
                              <div className="flex items-center gap-2">
                                <Avatar className="h-6 w-6">
                                  <AvatarImage src={participant?.photoUrl} />
                                  <AvatarFallback>{getInitials(participant?.name || '')}</AvatarFallback>
                                </Avatar>
                                <span className="font-medium">{participant?.name}</span>
                                <Badge variant={p.isPaid ? 'default' : 'secondary'} className={p.isPaid ? 'bg-green-500' : ''}>
                                  {p.isPaid ? 'Payé' : 'Non payé'}
                                </Badge>
                              </div>
                              <div className="flex items-center gap-4">
                                <span className="font-mono text-sm">{p.amount.toFixed(2)} MAD</span>
                                {canPay && <Button size="sm" variant="outline" onClick={() => handlePayBillPart(bill.id, p.userId)}>Payer</Button>}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </CardContent>
                  </Card>
                );
              }) : (
                <p className="text-sm text-muted-foreground text-center py-4">Aucune dépense partagée pour le moment.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="calendar">
          <Card>
            <CardHeader>
              <CardTitle>Calendrier Partagé</CardTitle>
              <CardDescription>Planifiez les jours de nettoyage, les événements et les rappels importants.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col md:flex-row gap-8">
              <div className="flex-1">
                 <Calendar
                    mode="single"
                    selected={new Date()}
                    className="rounded-md border"
                  />
              </div>
              <div className="flex-1 space-y-4">
                <h3 className="font-semibold text-lg">Événements à venir</h3>
                <div className="space-y-2">
                  {events.length > 0 ? events.map(event => (
                     <div key={event.id} className="flex items-start justify-between p-3 rounded-md bg-muted/50 group">
                        <div>
                          <p className="font-medium">{event.title}</p>
                          <p className="text-sm text-muted-foreground">{new Date(event.date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
                        </div>
                         <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100" onClick={() => handleDeleteEvent(event.id)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                         </Button>
                    </div>
                  )) : (
                    <p className="text-sm text-muted-foreground text-center py-4">Aucun événement à venir.</p>
                  )}
                </div>
                 <AddEventDialog group={group} onAddEvent={handleAddEvent} />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="groceries">
          <Card>
            <CardHeader>
              <CardTitle>Liste d'Épicerie</CardTitle>
              <CardDescription>Ajoutez les articles dont vous avez besoin. Cochez-les une fois achetés.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAddGrocery} className="flex gap-2 mb-4">
                <Input 
                  placeholder="Ex: Lait, pain, œufs..."
                  value={newGroceryItem}
                  onChange={(e) => setNewGroceryItem(e.target.value)}
                />
                <Button type="submit"><PlusCircle className="mr-2 h-4 w-4" /> Ajouter</Button>
              </form>
              <div className="space-y-2">
                {groceries.length > 0 ? groceries.map(item => {
                  const buyer = item.buyerId ? roommates.find(r => r.id === item.buyerId) : null;
                  return (
                    <div key={item.id} className="flex items-center gap-3 p-3 rounded-md bg-muted/50 group">
                      <Checkbox 
                        id={`grocery-${item.id}`} 
                        checked={item.isBought}
                        onCheckedChange={() => handleToggleGrocery(item.id)}
                      />
                      <label htmlFor={`grocery-${item.id}`} className={`flex-1 ${item.isBought ? 'line-through text-muted-foreground' : ''}`}>
                        {item.name}
                      </label>
                      {item.isBought && buyer && (
                         <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <span>Acheté par:</span>
                            <Avatar className="h-5 w-5">
                               <AvatarImage src={buyer.photoUrl} />
                               <AvatarFallback>{getInitials(buyer.name)}</AvatarFallback>
                            </Avatar>
                         </div>
                      )}
                       <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100" onClick={() => handleDeleteGrocery(item.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                    </div>
                  );
                }) : (
                    <p className="text-sm text-muted-foreground text-center py-4">La liste d'épicerie est vide.</p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
