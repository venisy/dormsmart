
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
import { useToast } from '@/hooks/use-toast';
import { useState, type FormEvent, type ChangeEvent } from 'react';
import { Logo } from '@/components/logo';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { classCycles } from '@/lib/class-data';
import Image from 'next/image';
import { Loader2, UploadCloud, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';


export default function SignupPage() {
    const router = useRouter();
    const { toast } = useToast();
    const [filiere, setFiliere] = useState('');
    const [photoPreview, setPhotoPreview] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handlePhotoChange = (e: ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            const reader = new FileReader();
            reader.onloadend = () => {
                setPhotoPreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        } else {
            setPhotoPreview(null);
        }
    };

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setIsLoading(true);
        setError(null);

        if (!filiere) {
            setError("Veuillez sélectionner votre filière.");
            setIsLoading(false);
            return;
        }

        const formData = new FormData(event.currentTarget);
        const name = formData.get('full-name') as string;
        const email = formData.get('email') as string;
        const password = formData.get('password') as string;
        const whatsappNumber = formData.get('whatsapp') as string;

        try {
            const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
            const response = await fetch(`${apiUrl}/auth/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    name,
                    email,
                    password,
                    filiere,
                    whatsapp_number: whatsappNumber,
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                setError(data.error?.message || 'Erreur lors de l\'inscription');
                setIsLoading(false);
                return;
            }

            toast({
                title: 'Inscription réussie!',
                description: 'Votre compte a été créé. Il est en attente de validation par un administrateur.',
            });
            router.push('/login');
        } catch (err) {
            setError('Erreur de connexion. Vérifiez votre connexion internet.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md">
            <CardHeader>
            <div className="flex items-center justify-center mb-4">
                <Logo className="relative h-12 w-12 text-primary" />
            </div>
            <CardTitle className="text-2xl font-bold text-center">Créer un compte Étudiant</CardTitle>
            <CardDescription className="text-center">
                Rejoignez SupInternat pour gérer votre résidence.
            </CardDescription>
            </CardHeader>
            <CardContent>
            <form onSubmit={handleSubmit} className="grid gap-4">
                 <div className="grid gap-2 items-center justify-center">
                    <Label htmlFor="photo" className="text-center">Photo Personnelle</Label>
                    <div className="relative w-24 h-24 group">
                        <input id="photo" name="photo" type="file" accept="image/*" onChange={handlePhotoChange} className="sr-only"/>
                        <Label htmlFor="photo" className="cursor-pointer w-full h-full rounded-full border-2 border-dashed border-muted-foreground/50 flex items-center justify-center bg-muted/50 hover:bg-muted/80 transition-colors">
                            {photoPreview ? (
                                <Image src={photoPreview} alt="Aperçu" fill className="rounded-full object-cover" />
                            ) : (
                                <div className="text-center text-muted-foreground">
                                    <UploadCloud className="h-8 w-8 mx-auto" />
                                    <span className="text-xs">Télécharger</span>
                                </div>
                            )}
                        </Label>
                    </div>
                </div>
                <div className="grid gap-2">
                <Label htmlFor="full-name">Nom complet</Label>
                <Input id="full-name" name="full-name" placeholder="Prénom Nom" required />
                </div>
                <div className="grid gap-2">
                <Label htmlFor="filiere">Filière</Label>
                <Select name="filiere" required onValueChange={setFiliere}>
                    <SelectTrigger id="filiere">
                        <SelectValue placeholder="Sélectionnez votre filière" />
                    </SelectTrigger>
                    <SelectContent>
                        {classCycles.map(cycle => (
                        <SelectGroup key={cycle.name}>
                            <SelectLabel>{cycle.name}</SelectLabel>
                            {cycle.specializations.map(spec => (
                            <SelectItem key={spec.name} value={spec.name}>
                                {spec.name}
                            </SelectItem>
                            ))}
                        </SelectGroup>
                        ))}
                    </SelectContent>
                    </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                        <Label htmlFor="email">Email</Label>
                        <Input
                            id="email"
                            name="email"
                            type="email"
                            placeholder="nom@suptech-sante.fr"
                            required
                        />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="whatsapp">Numéro WhatsApp</Label>
                        <Input
                            id="whatsapp"
                            name="whatsapp"
                            type="tel"
                            placeholder="+212 6 00 00 00 00"
                            required
                        />
                    </div>
                </div>
                <div className="grid gap-2">
                <Label htmlFor="password">Mot de passe</Label>
                <Input id="password" name="password" type="password" required />
                </div>

                {error && (
                    <Alert variant="destructive">
                        <AlertCircle className="h-4 w-4" />
                        <AlertTitle>Échec de l'inscription</AlertTitle>
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}
               
                <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Création en cours...</> : 'Créer mon compte'}
                </Button>
            </form>
            <div className="mt-4 text-center text-sm">
                Déjà un compte?{' '}
                <a href="/login" className="underline text-primary">
                Se connecter
                </a>
            </div>
            </CardContent>
        </Card>
        </div>
    );
}