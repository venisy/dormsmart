import type { ClassCycle } from './types';

export const classCycles: ClassCycle[] = [
  {
    name: 'Cycles classes préparatoires',
    description: 'Première et deuxième année de préparation.',
    specializations: [
      { name: '1ère Année Préparatoire', years: 1 },
      { name: '2ème Année Préparatoire', years: 1 },
    ],
  },
  {
    name: 'Cycle Licence',
    description: 'Formations de niveau bac+3.',
    specializations: [
      { name: 'Licence en Maintenance Médicale (L2M)', years: 3 },
      { name: 'Licence en Génie Industriel et Logistique Hospitalière (LGILH)', years: 3 },
      { name: 'Licence en Informatique Décisionnelle et e-Santé (LIDe-S)', years: 3 },
      { name: 'Licence en Sciences de Gestion (LSG)', years: 3 },
      { name: 'Licence en Techniques de Laboratoires de Biologie Médicale (LTech-Labo)', years: 3 },
      { name: 'Licence Infirmier Polyvalent (LIP)', years: 3 },
      { name: 'Licence Infirmier en Anesthésie et Réanimation (LIAR)', years: 3 },
      { name: 'Licence Infirmier en Instrumentalisation de Bloc Opératoire (L2IBO)', years: 3 },
      { name: 'Licence en Management et Marketing Digital du Sport et Santé', years: 3 },
      { name: 'Licence en Ingénierie et fabrication des dispositifs médicaux', years: 3 },
    ],
  },
  {
    name: 'Cycle Master',
    description: 'Formations de niveau bac+5.',
    specializations: [
      { name: 'Master en dispositifs médicaux et affaires réglementaires', years: 2 },
      { name: 'Master en Maintenance et Génie biomédical', years: 2 },
      { name: 'Master en entreprenariat et Management Technologique', years: 2 },
    ],
  },
  {
    name: 'Cycle Ingénieur',
    description: 'Formations d\'ingénieurs spécialisés.',
    specializations: [
      { name: 'Génie Biomédical', years: 3 },
      { name: 'Génie digital et intelligence Artificielle en santé', years: 3 },
      { name: 'Ingénierie Biotechnologie', years: 3 },
    ],
  },
];
