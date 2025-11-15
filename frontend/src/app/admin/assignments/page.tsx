'use client';

import { useState, useMemo, memo } from 'react';
import dynamic from 'next/dynamic';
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
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import type { User, Dorm } from '@/lib/types';
import { Save, Users, Building, PenSquare, Info, School, Phone, X, Loader2, Mail } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { mockUsers, mockDorms } from '@/lib/mock-data';
import { debug } from '@/lib/logger';

const StudentInfoDialog = memo(({ student }: { student: User }) => {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-sm font-normal">
          <Info className="mr-2 h-4 w-4" /> Voir infos
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
             <Avatar className="h-12 w-12">
                <AvatarImage src={student.photoUrl || `https://i.pravatar.cc/150?u=${student.id}`} alt={student.name} />
                <AvatarFallback>{student.name.substring(0, 2).toUpperCase()}</AvatarFallback>
            </Avatar>
            <span>{student.name}</span>
          </DialogTitle>
          <DialogDescription>Détails du profil de l'étudiant.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
            <div className="flex items-center">
                <School className="h-5 w-5 mr-3 text-muted-foreground" />
                <div>
                    <p className="font-semibold">Filière</p>
                    <p className="text-sm text-muted-foreground">{student.filiere}</p>
                </div>
            </div>
             <div className="flex items-center">
                <Mail className="h-5 w-5 mr-3 text-muted-foreground" />
                <div>
                    <p className="font-semibold">Email</p>
                    <p className="text-sm text-muted-foreground">{student.email}</p>
                </div>
            </div>
            <div className="flex items-center">
                <Phone className="h-5 w-5 mr-3 text-muted-foreground" />
                <div>
                    <p className="font-semibold">WhatsApp</p>
                    <p className="text-sm text-muted-foreground">{student.whatsappNumber}</p>
                </div>
            </div>
        </div>
      </DialogContent>
    </Dialog>
  );
});
StudentInfoDialog.displayName = 'StudentInfoDialog';


export default function AdminAssignmentsPage() {
  const { toast } = useToast();
  
  const [allUsers, setAllUsers] = useState<User[]>(mockUsers);
  const [dorms] = useState<Dorm[]>(mockDorms);
  const [isSaving, setIsSaving] = useState<string | null>(null);

  const students = useMemo(() => {
    return allUsers.filter(u => u.status === 'active' && u.role === 'student');
  }, [allUsers]);
  
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [assignment, setAssignment] = useState<{ dormId: string; roomNumber: string }>({
    dormId: '',
    roomNumber: '',
  });

  const handleEdit = (student: User) => {
    setEditingStudentId(student.id);
    setAssignment({
      dormId: student.dormId || '',
      roomNumber: student.roomNumber || '',
    });
  };

  const handleCancel = () => {
    setEditingStudentId(null);
    setAssignment({ dormId: '', roomNumber: '' });
  };

  const handleSave = async (studentId: string) => {
    setIsSaving(studentId);
    
    // TODO: Connect to your backend API to save the assignment
    // Example: await fetch('/api/assignments', { method: 'POST', body: JSON.stringify({ studentId, ...assignment }) });
    debug('Saving assignment for student:', studentId, assignment);

    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    setAllUsers(prevUsers => prevUsers.map(user => {
      if (user.id === studentId) {
        return {
          ...user,
          dormId: assignment.dormId,
          roomNumber: assignment.roomNumber,
          interestedDormId: '', // Clear interest after assignment
        };
      }
      return user;
    }));

    toast({
        title: 'Affectation sauvegardée',
        description: 'Les informations de résidence ont été mises à jour pour l\'étudiant.',
    });
    setEditingStudentId(null);
    setIsSaving(null);
  };

  const getDormName = (dormId: string) => {
      const dorm = dorms?.find(d => d.id === dormId);
      return dorm ? dorm.name : 'N/A';
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-2xl font-bold">Gestion des Affectations</CardTitle>
        <CardDescription>
          Affectez des résidences et des chambres aux étudiants actifs.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {students && students.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>N° Étudiant</TableHead>
                <TableHead>Nom</TableHead>
                <TableHead>Bâtiment</TableHead>
                <TableHead>Chambre</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {students.map((student) => (
                <TableRow key={student.id}>
                  <TableCell className="font-mono text-xs">{student.studentNumber || 'N/A'}</TableCell>
                  <TableCell>
                    <div className="font-medium">{student.name}</div>
                     <StudentInfoDialog student={student} />
                    {student.interestedDormId && !student.dormId && (
                        <Badge variant="secondary" className="ml-2 mt-1">
                           Intéressé par: {getDormName(student.interestedDormId)}
                        </Badge>
                    )}
                  </TableCell>
                  {editingStudentId === student.id ? (
                    <>
                      <TableCell>
                        <Select
                          value={assignment.dormId}
                          onValueChange={(value) => setAssignment(prev => ({ ...prev, dormId: value }))}
                          disabled={!!isSaving}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Choisir un bâtiment" />
                          </SelectTrigger>
                          <SelectContent>
                            {dorms?.map(dorm => (
                              <SelectItem key={dorm.id} value={dorm.id}>
                                {dorm.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        <Input
                          type="text"
                          placeholder="N° de chambre"
                          value={assignment.roomNumber}
                          onChange={(e) => setAssignment(prev => ({ ...prev, roomNumber: e.target.value }))}
                          disabled={!!isSaving}
                        />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" onClick={() => handleSave(student.id)} disabled={!!isSaving}>
                          {isSaving === student.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4 text-green-500" />}
                        </Button>
                        <Button variant="ghost" size="icon" onClick={handleCancel} disabled={!!isSaving}>
                          <X className="h-4 w-4 text-red-500" />
                        </Button>
                      </TableCell>
                    </>
                  ) : (
                    <>
                      <TableCell>
                        {student.dormId ? getDormName(student.dormId) : <Badge variant="outline">Non affecté</Badge>}
                      </TableCell>
                      <TableCell>{student.roomNumber || '-'}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="outline" size="sm" onClick={() => handleEdit(student)}>
                          <PenSquare className="mr-2 h-4 w-4" />
                          {student.dormId ? 'Modifier' : 'Affecter'}
                        </Button>
                      </TableCell>
                    </>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <div className="text-center py-10 text-muted-foreground">
            <Users className="mx-auto h-12 w-12" />
            <h3 className="mt-4 text-lg font-semibold">Aucun étudiant actif</h3>
            <p className="mt-2 text-sm">Validez de nouveaux étudiants pour pouvoir les affecter.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
