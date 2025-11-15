"use client";

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Trash2, UserPlus } from 'lucide-react';

export default function AdminsPage() {
  const { toast } = useToast();
  const [admins, setAdmins] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '' });

  const fetchAdmins = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const res = await fetch(`${apiUrl}/admin/users`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to fetch admins');
      const data = await res.json();
      // data.data may be nested as { data: admins }
      const list = data.data?.data ?? data.data ?? [];
      setAdmins(Array.isArray(list) ? list : []);
    } catch (e) {
      console.error('Error fetching admins', e);
      toast({ title: 'Erreur', description: 'Impossible de charger la liste des administrateurs', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAdmins(); }, []);

  const handleCreate = async () => {
    if (!form.name || !form.email || !form.password) {
      toast({ title: 'Erreur', description: 'Remplissez tous les champs', variant: 'destructive' });
      return;
    }

    try {
      setCreating(true);
      const token = localStorage.getItem('token');
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const res = await fetch(`${apiUrl}/admin/users/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(form)
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message || json.message || 'Failed');
      toast({ title: 'Succès', description: 'Administrateur ajouté' });
      setForm({ name: '', email: '', password: '' });
      fetchAdmins();
    } catch (e: any) {
      console.error(e);
      toast({ title: 'Erreur', description: e.message || 'Impossible d\'ajouter', variant: 'destructive' });
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Supprimer cet administrateur ?')) return;
    try {
      const token = localStorage.getItem('token');
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const res = await fetch(`${apiUrl}/admin/users/delete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ id })
      });

      if (!res.ok) {
        let json;
        try { json = await res.json(); } catch (e) { json = null; }
        const message = json?.error?.message || json?.message || 'Failed to delete admin';
        throw new Error(message);
      }

      toast({ title: 'Succès', description: 'Administrateur supprimé' });
      fetchAdmins();
    } catch (e) {
      console.error('Error deleting admin:', e);
      toast({ title: 'Erreur', description: e instanceof Error ? e.message : 'Impossible de supprimer', variant: 'destructive' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Administrateurs</h1>
        <div className="flex items-center gap-2">
          <div className="grid grid-cols-3 gap-2">
            <Input placeholder="Nom" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <Input placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <Input placeholder="Mot de passe" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>
          <Button onClick={handleCreate} disabled={creating}><UserPlus className="mr-2" />Ajouter</Button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-10"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : (
        <div className="grid gap-4">
          {admins.length === 0 ? (
            <Card><CardContent className="text-center text-muted-foreground">Aucun administrateur trouvé.</CardContent></Card>
          ) : admins.map(a => (
            <Card key={a.id}>
              <CardHeader>
                <CardTitle>{a.name}</CardTitle>
                <CardDescription>{a.email}</CardDescription>
              </CardHeader>
              <CardFooter className="flex justify-end">
                <Button variant="destructive" onClick={() => handleDelete(a.id)}><Trash2 className="mr-2"/>Supprimer</Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
