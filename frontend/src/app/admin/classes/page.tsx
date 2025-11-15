"use client";

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Trash2, Plus } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface ClassProgram {
  id: string;
  code: string;
  name: string;
  description: string;
  capacity: number;
  cycle: string;
}

interface Specialization {
  id: string;
  name: string;
  years: number;
}

interface ClassCycle {
  id: string;
  name: string;
  description: string;
  specializations: Specialization[];
}

export default function ManageClassesPage() {
  const { toast } = useToast();
  const [cycles, setCycles] = useState<ClassCycle[]>([]);
  const [classes, setClasses] = useState<ClassProgram[]>([]);
  const [newCycleName, setNewCycleName] = useState('');
  const [newCycleDescription, setNewCycleDescription] = useState('');
  const [newSpecializationName, setNewSpecializationName] = useState('');
  const [newSpecializationYears, setNewSpecializationYears] = useState('');
  const [selectedCycleId, setSelectedCycleId] = useState('');
  const [newClassName, setNewClassName] = useState('');
  const [newClassCode, setNewClassCode] = useState('');
  const [newClassCapacity, setNewClassCapacity] = useState('100');
  const [newClassDescription, setNewClassDescription] = useState('');

  useEffect(() => {
    fetchCycles();
    fetchClasses();
  }, []);

  const fetchClasses = async () => {
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch(`${apiUrl}/classes`, { headers });
      const data = await res.json();
      if (data.success) {
        setClasses(data.data || []);
      }
    } catch (error) {
      console.error('Failed to fetch classes', error);
    }
  };

  const fetchCycles = async () => {
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch(`${apiUrl}/cycles`, { headers });
      const data = await res.json();
      if (data.success) {
        const cyclesWithSpecializations = await Promise.all(data.data.map(async (cycle: any) => {
          const specRes = await fetch(`${apiUrl}/cycles/${cycle.id}/specializations`, { headers });
          const specData = await specRes.json();
          return { ...cycle, specializations: specData.success ? specData.data : [] };
        }));
        setCycles(cyclesWithSpecializations);
      }
    } catch (error) {
      console.error('Failed to fetch cycles', error);
    }
  };

  const handleCreateCycle = async () => {
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch(`${apiUrl}/cycles`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ name: newCycleName, description: newCycleDescription }),
      });
      
      if (res.ok) {
        fetchCycles();
        setNewCycleName('');
        setNewCycleDescription('');
        alert('Cycle créé avec succès');
      } else {
        const error = await res.json();
        alert(`Erreur: ${error.error?.message || 'Impossible de créer le cycle'}`);
      }
    } catch (error) {
      console.error('Failed to create cycle', error);
      alert('Erreur de connexion');
    }
  };

  const handleCreateSpecialization = async () => {
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch(`${apiUrl}/specializations`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          cycle_id: selectedCycleId,
          name: newSpecializationName,
          years: parseInt(newSpecializationYears, 10),
        }),
      });
      
      if (res.ok) {
        fetchCycles();
        setNewSpecializationName('');
        setNewSpecializationYears('');
        setSelectedCycleId('');
        toast({
          title: 'Succès',
          description: 'Spécialisation créée avec succès',
        });
      } else {
        const error = await res.json();
        toast({
          title: 'Erreur',
          description: error.error?.message || 'Impossible de créer la spécialisation',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Failed to create specialization', error);
      toast({
        title: 'Erreur',
        description: 'Erreur de connexion',
        variant: 'destructive',
      });
    }
  };

  const handleCreateClass = async () => {
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const cycleName = (() => {
        const sel = cycles.find((c) => c.id === selectedCycleId);
        return sel ? sel.name : (selectedCycleId || '');
      })();

      const res = await fetch(`${apiUrl}/classes`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          code: newClassCode,
          name: newClassName,
          description: newClassDescription,
          capacity: parseInt(newClassCapacity || '0', 10) || 0,
          cycle: cycleName || 'Uncategorized'
        })
      });

      if (res.ok) {
        setNewClassCode('');
        setNewClassName('');
        setNewClassCapacity('100');
        setNewClassDescription('');
        fetchClasses();
        toast({ title: 'Succès', description: 'Classe créée avec succès' });
      } else {
        const err = await res.json();
        toast({ title: 'Erreur', description: err.error?.message || 'Impossible de créer la classe', variant: 'destructive' });
      }
    } catch (error) {
      console.error('Failed to create class', error);
      toast({ title: 'Erreur', description: 'Erreur de connexion', variant: 'destructive' });
    }
  };

  const handleDeleteCycle = async (cycleId: string) => {
    if (!confirm('Supprimer ce cycle et toutes ses spécialisations ?')) return;
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(`${apiUrl}/cycles/${cycleId}`, { method: 'DELETE', headers });
      if (res.ok) {
        fetchCycles();
        toast({ title: 'Supprimé', description: 'Cycle supprimé' });
      } else {
        toast({ title: 'Erreur', description: 'Impossible de supprimer le cycle', variant: 'destructive' });
      }
    } catch (error) {
      console.error('Failed to delete cycle', error);
      toast({ title: 'Erreur', description: 'Erreur de connexion', variant: 'destructive' });
    }
  };

  const handleDeleteSpecialization = async (specId: string) => {
    if (!confirm('Supprimer cette spécialisation ?')) return;
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(`${apiUrl}/specializations/${specId}`, { method: 'DELETE', headers });
      if (res.ok) {
        fetchCycles();
        toast({ title: 'Supprimé', description: 'Spécialisation supprimée' });
      } else {
        toast({ title: 'Erreur', description: 'Impossible de supprimer la spécialisation', variant: 'destructive' });
      }
    } catch (error) {
      console.error('Failed to delete specialization', error);
      toast({ title: 'Erreur', description: 'Erreur de connexion', variant: 'destructive' });
    }
  };

  const handleDeleteClass = async (classId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette classe?')) return;

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch(`${apiUrl}/classes/${classId}`, {
        method: 'DELETE',
        headers,
      });
      
      if (res.ok) {
        fetchClasses();
        toast({
          title: 'Succès',
          description: 'Classe supprimée avec succès',
        });
      } else {
        toast({
          title: 'Erreur',
          description: 'Impossible de supprimer la classe',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Failed to delete class', error);
      toast({
        title: 'Erreur',
        description: 'Erreur de connexion',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">Gestion des Filières et Classes</h1>
      
      {/* Classes Section */}
      <div className="mb-8">
        <h2 className="text-xl font-bold mb-4">Classes Disponibles</h2>
        <div className="grid gap-4">
          {Object.entries(
            classes.reduce((acc, cls) => {
              if (!acc[cls.cycle]) acc[cls.cycle] = [];
              acc[cls.cycle].push(cls);
              return acc;
            }, {} as Record<string, ClassProgram[]>)
          ).map(([cycle, cyclClasses]) => (
            <Card key={cycle}>
              <CardHeader>
                <CardTitle className="text-lg">{cycle}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {cyclClasses.map((cls) => (
                    <div key={cls.id} className="flex items-center justify-between p-3 bg-gray-50 rounded">
                      <div className="flex-1">
                        <p className="font-semibold">{cls.name}</p>
                        <p className="text-sm text-gray-600">{cls.code} • Capacity: {cls.capacity}</p>
                        {cls.description && <p className="text-sm text-gray-500">{cls.description}</p>}
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-red-500 hover:text-red-700"
                        onClick={() => handleDeleteClass(cls.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Créer un nouveau cycle</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              placeholder="Nom du cycle"
              value={newCycleName}
              onChange={(e) => setNewCycleName(e.target.value)}
            />
            <Input
              placeholder="Description du cycle"
              value={newCycleDescription}
              onChange={(e) => setNewCycleDescription(e.target.value)}
            />
            <Button onClick={handleCreateCycle}>Créer Cycle</Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Créer une nouvelle spécialisation</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Select onValueChange={setSelectedCycleId} value={selectedCycleId}>
              <SelectTrigger>
                <SelectValue placeholder="Sélectionner un cycle" />
              </SelectTrigger>
              <SelectContent>
                {cycles.map((cycle) => (
                  <SelectItem key={cycle.id} value={cycle.id}>
                    {cycle.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              placeholder="Nom de la spécialisation"
              value={newSpecializationName}
              onChange={(e) => setNewSpecializationName(e.target.value)}
            />
            <Input
              type="number"
              placeholder="Années"
              value={newSpecializationYears}
              onChange={(e) => setNewSpecializationYears(e.target.value)}
            />
            <Button onClick={handleCreateSpecialization} disabled={!selectedCycleId}>
              Créer Spécialisation
            </Button>
          </CardContent>
        </Card>
      </div>
      <div className="mt-6">
        <Card>
          <CardHeader>
            <CardTitle>Créer une nouvelle classe</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input placeholder="Code (ex: PREP-1)" value={newClassCode} onChange={(e) => setNewClassCode(e.target.value)} />
            <Input placeholder="Nom de la classe" value={newClassName} onChange={(e) => setNewClassName(e.target.value)} />
            <Input placeholder="Capacité" type="number" value={newClassCapacity} onChange={(e) => setNewClassCapacity(e.target.value)} />
            <Select onValueChange={setSelectedCycleId} value={selectedCycleId}>
              <SelectTrigger>
                <SelectValue placeholder="Sélectionner un cycle (optionnel)" />
              </SelectTrigger>
              <SelectContent>
                {cycles.map((cycle) => (
                  <SelectItem key={cycle.id} value={cycle.id}>{cycle.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input placeholder="Description (optionnel)" value={newClassDescription} onChange={(e) => setNewClassDescription(e.target.value)} />
            <Button onClick={handleCreateClass}><Plus className="mr-2" />Créer Classe</Button>
          </CardContent>
        </Card>
      </div>

      <div className="mt-8">
        <h2 className="text-xl font-bold mb-4">Cycles et Spécialisations existants</h2>
        <div className="space-y-4">
          {cycles.map((cycle) => (
            <Card key={cycle.id}>
              <CardHeader className="flex items-center justify-between">
                <CardTitle>{cycle.name}</CardTitle>
                <div>
                  <Button variant="ghost" size="icon" onClick={() => handleDeleteCycle(cycle.id)} className="text-red-500 hover:text-red-700">Delete</Button>
                </div>
              </CardHeader>
              <CardContent>
                <p>{cycle.description}</p>
                <ul className="list-disc pl-5 mt-2">
                  {cycle.specializations.map((spec) => (
                    <li key={spec.id} className="flex items-center justify-between">
                      <span>{spec.name} ({spec.years} ans)</span>
                      <Button variant="ghost" size="icon" onClick={() => handleDeleteSpecialization(spec.id)} className="text-red-500 hover:text-red-700">Delete</Button>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}