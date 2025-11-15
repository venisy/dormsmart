"use client";

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Plus, Edit2, Trash2, Search } from 'lucide-react';

interface Student {
  id: string;
  name: string;
  email: string;
  whatsapp_number?: string;
  filiere?: string;
  status: string;
  specialization_id?: string;
  student_number?: string;
  dorm_id?: string;
  room_number?: string;
  photo_url?: string;
}

interface Specialization {
  id: string;
  name: string;
}

interface Cycle {
  id: string;
  name: string;
}

interface Dorm {
  id: string;
  name: string;
}

export default function ManageStudentsPage() {
  const { toast } = useToast();
  const [students, setStudents] = useState<Student[]>([]);
  const [cycles, setCycles] = useState<Cycle[]>([]);
  const [specializations, setSpecializations] = useState<Specialization[]>([]);
  const [dorms, setDorms] = useState<Dorm[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  
  // New student form
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [formData, setFormData] = useState<Partial<Student>>({
    name: '',
    email: '',
    filiere: '',
    whatsapp_number: '',
    specialization_id: '',
    student_number: '',
    dorm_id: '',
    room_number: '',
    status: 'active',
  });
  const [password, setPassword] = useState('');
  const [formLoading, setFormLoading] = useState(false);
  
  // Edit student
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (statusFilter !== 'all') {
      // Data is already filtered on display
    }
  }, [statusFilter]);

  // Robust extractor for backend responses that may nest arrays
  const parseArray = (payload: any) => {
    if (!payload) return [];
    if (Array.isArray(payload)) return payload;
    if (Array.isArray(payload.data)) return payload.data;
    if (Array.isArray(payload.data?.data)) return payload.data.data;
    return [];
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      // Fetch students
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const studentsRes = await fetch(`${apiUrl}/admin/students`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      
      if (studentsRes.ok) {
        const data = await studentsRes.json();
        setStudents(parseArray(data));
      } else {
        setStudents([]);
      }
      
      // Fetch cycles
      const cyclesRes = await fetch(`${apiUrl}/cycles`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      
      if (cyclesRes.ok) {
        const data = await cyclesRes.json();
        setCycles(parseArray(data));
      } else {
        setCycles([]);
      }
      
      // Fetch dorms
      const dormsRes = await fetch(`${apiUrl}/admin/dorms`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      
      if (dormsRes.ok) {
        const data = await dormsRes.json();
        setDorms(parseArray(data));
      } else {
        setDorms([]);
      }
    } catch (error) {
      console.error('Failed to fetch data', error);
      toast({
        title: 'Erreur',
        description: 'Impossible de charger les données',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchSpecializations = async (cycleId: string) => {
    try {
      const token = localStorage.getItem('token');
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const res = await fetch(`${apiUrl}/cycles/${cycleId}/specializations`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      
      if (res.ok) {
        const data = await res.json();
        setSpecializations(parseArray(data));
      }
    } catch (error) {
      console.error('Failed to fetch specializations', error);
    }
  };

  const handleCycleChange = (cycleId: string) => {
    setFormData({ ...formData, specialization_id: '' });
    if (cycleId) {
      fetchSpecializations(cycleId);
    } else {
      setSpecializations([]);
    }
  };

  const handleCreateStudent = async () => {
    try {
      if (!formData.name || !formData.email || !password) {
        toast({
          title: 'Validation',
          description: 'Nom, email et mot de passe sont obligatoires',
          variant: 'destructive',
        });
        return;
      }

      setFormLoading(true);
      const token = localStorage.getItem('token');
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

      const res = await fetch(`${apiUrl}/admin/students/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...formData,
          password,
        }),
      });

      if (res.ok) {
        toast({
          title: 'Succès',
          description: 'Étudiant créé avec succès',
        });
        setFormData({
          name: '',
          email: '',
          filiere: '',
          whatsapp_number: '',
          specialization_id: '',
          student_number: '',
          dorm_id: '',
          room_number: '',
          status: 'active',
        });
        setPassword('');
        setIsAddDialogOpen(false);
        fetchData();
      } else {
        const error = await res.json();
        toast({
          title: 'Erreur',
          description: error.error?.message || 'Impossible de créer l\'étudiant',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error creating student', error);
      toast({
        title: 'Erreur',
        description: 'Une erreur est survenue',
        variant: 'destructive',
      });
    } finally {
      setFormLoading(false);
    }
  };

  const handleUpdateStudent = async () => {
    try {
      if (!editingStudent) return;

      setFormLoading(true);
      const token = localStorage.getItem('token');
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

      const res = await fetch(`${apiUrl}/admin/students/${editingStudent.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(editingStudent),
      });

      if (res.ok) {
        toast({
          title: 'Succès',
          description: 'Étudiant mis à jour avec succès',
        });
        setIsEditDialogOpen(false);
        setEditingStudent(null);
        fetchData();
      } else {
        throw new Error('Failed to update student');
      }
    } catch (error) {
      console.error('Error updating student', error);
      toast({
        title: 'Erreur',
        description: 'Impossible de mettre à jour l\'étudiant',
        variant: 'destructive',
      });
    } finally {
      setFormLoading(false);
    }
  };

  const handleDeleteStudent = async (studentId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cet étudiant?')) return;
    
    try {
      const token = localStorage.getItem('token');
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const res = await fetch(`${apiUrl}/admin/students/${studentId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (res.ok) {
        toast({
          title: 'Succès',
          description: 'Étudiant supprimé avec succès',
        });
        fetchData();
      }
    } catch (error) {
      console.error('Error deleting student', error);
      toast({
        title: 'Erreur',
        description: 'Impossible de supprimer l\'étudiant',
        variant: 'destructive',
      });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-500';
      case 'pending':
        return 'bg-yellow-500';
      case 'inactive':
        return 'bg-gray-500';
      case 'rejected':
        return 'bg-red-500';
      default:
        return 'bg-gray-500';
    }
  };

  const filteredStudents = students.filter(student => {
    const matchesSearch = student.name.toLowerCase().includes(search.toLowerCase()) ||
                         student.email.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || student.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Gestion des Étudiants</h1>
          <p className="text-gray-600">Gérez les inscriptions et les informations des étudiants</p>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="mr-2 h-4 w-4" /> Ajouter un Étudiant</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Ajouter un Nouvel Étudiant</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <Input
                placeholder="Nom *"
                value={formData.name || ''}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
              <Input
                type="email"
                placeholder="Email *"
                value={formData.email || ''}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
              <Input
                type="password"
                placeholder="Mot de passe *"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <Input
                placeholder="Filière"
                value={formData.filiere || ''}
                onChange={(e) => setFormData({ ...formData, filiere: e.target.value })}
              />
              <Input
                placeholder="Numéro WhatsApp"
                value={formData.whatsapp_number || ''}
                onChange={(e) => setFormData({ ...formData, whatsapp_number: e.target.value })}
              />
              <Select value={formData.status || 'active'} onValueChange={(value) => setFormData({ ...formData, status: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Statut" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Actif</SelectItem>
                  <SelectItem value="pending">En attente</SelectItem>
                  <SelectItem value="inactive">Inactif</SelectItem>
                </SelectContent>
              </Select>
              <Select value={formData.dorm_id || ''} onValueChange={(value) => setFormData({ ...formData, dorm_id: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Dortoir" />
                </SelectTrigger>
                <SelectContent>
                  {dorms.map((dorm) => (
                    <SelectItem key={dorm.id} value={dorm.id}>{dorm.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                placeholder="Numéro de chambre"
                value={formData.room_number || ''}
                onChange={(e) => setFormData({ ...formData, room_number: e.target.value })}
              />
              <Input
                placeholder="Numéro d'étudiant"
                value={formData.student_number || ''}
                onChange={(e) => setFormData({ ...formData, student_number: e.target.value })}
              />
              <Button onClick={handleCreateStudent} disabled={formLoading} className="w-full">
                {formLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
                Créer l'Étudiant
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Liste des Étudiants</CardTitle>
          <CardDescription>Total: {students.length} étudiants</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Chercher par nom ou email..."
                  className="pl-10"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Filtrer par statut" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les statuts</SelectItem>
                  <SelectItem value="active">Actif</SelectItem>
                  <SelectItem value="pending">En attente</SelectItem>
                  <SelectItem value="inactive">Inactif</SelectItem>
                  <SelectItem value="rejected">Rejeté</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nom</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Filière</TableHead>
                    <TableHead>Statut</TableHead>
                    <TableHead>Dortoir</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredStudents.length > 0 ? (
                    filteredStudents.map((student) => (
                      <TableRow key={student.id}>
                        <TableCell className="font-medium">{student.name}</TableCell>
                        <TableCell>{student.email}</TableCell>
                        <TableCell>{student.filiere || '-'}</TableCell>
                        <TableCell>
                          <Badge className={getStatusColor(student.status)}>
                            {student.status}
                          </Badge>
                        </TableCell>
                        <TableCell>{student.dorm_id ? student.room_number : '-'}</TableCell>
                        <TableCell className="text-right space-x-2">
                          <Dialog open={isEditDialogOpen && editingStudent?.id === student.id} onOpenChange={setIsEditDialogOpen}>
                            <DialogTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setEditingStudent(student)}
                              >
                                <Edit2 className="h-4 w-4" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                              <DialogHeader>
                                <DialogTitle>Modifier l'Étudiant</DialogTitle>
                              </DialogHeader>
                              {editingStudent && (
                                <div className="space-y-4">
                                  <Input
                                    placeholder="Nom"
                                    value={editingStudent.name}
                                    onChange={(e) => setEditingStudent({ ...editingStudent, name: e.target.value })}
                                  />
                                  <Input
                                    type="email"
                                    placeholder="Email"
                                    value={editingStudent.email}
                                    onChange={(e) => setEditingStudent({ ...editingStudent, email: e.target.value })}
                                  />
                                  <Input
                                    placeholder="Filière"
                                    value={editingStudent.filiere || ''}
                                    onChange={(e) => setEditingStudent({ ...editingStudent, filiere: e.target.value })}
                                  />
                                  <Input
                                    placeholder="Numéro WhatsApp"
                                    value={editingStudent.whatsapp_number || ''}
                                    onChange={(e) => setEditingStudent({ ...editingStudent, whatsapp_number: e.target.value })}
                                  />
                                  <Select
                                    value={editingStudent.status}
                                    onValueChange={(value) => setEditingStudent({ ...editingStudent, status: value })}
                                  >
                                    <SelectTrigger>
                                      <SelectValue placeholder="Statut" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="active">Actif</SelectItem>
                                      <SelectItem value="pending">En attente</SelectItem>
                                      <SelectItem value="inactive">Inactif</SelectItem>
                                    </SelectContent>
                                  </Select>
                                  <Select
                                    value={editingStudent.dorm_id || ''}
                                    onValueChange={(value) => setEditingStudent({ ...editingStudent, dorm_id: value })}
                                  >
                                    <SelectTrigger>
                                      <SelectValue placeholder="Dortoir" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {dorms.map((dorm) => (
                                        <SelectItem key={dorm.id} value={dorm.id}>{dorm.name}</SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                  <Input
                                    placeholder="Numéro de chambre"
                                    value={editingStudent.room_number || ''}
                                    onChange={(e) => setEditingStudent({ ...editingStudent, room_number: e.target.value })}
                                  />
                                  <Input
                                    placeholder="Numéro d'étudiant"
                                    value={editingStudent.student_number || ''}
                                    onChange={(e) => setEditingStudent({ ...editingStudent, student_number: e.target.value })}
                                  />
                                  <Button onClick={handleUpdateStudent} disabled={formLoading} className="w-full">
                                    {formLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                    Enregistrer
                                  </Button>
                                </div>
                              )}
                            </DialogContent>
                          </Dialog>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDeleteStudent(student.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                        Aucun étudiant trouvé
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
