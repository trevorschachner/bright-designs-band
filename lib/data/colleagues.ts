/**
 * Designers, arrangers and technicians Bright Designs brings onto a show,
 * listed on /about under "With". Grouped by discipline: visual and guard
 * first, then percussion and sound.
 */

export type Colleague = {
  name: string;
  /** Disciplines, comma-separated, as the person would describe them. */
  role: string;
  /** Optional personal site or profile. */
  link?: string;
};

export const colleagues: Colleague[] = [
  { name: 'Nicole Davis', role: 'Visual Design, Choreography' },
  { name: 'Shane Barnes', role: 'Visual Design, Choreography' },
  { name: 'Hunter Dugie', role: 'Visual Design, Program Coordination' },
  { name: 'Richard Hinshaw', role: 'Visual Design' },
  { name: 'Bradley Klemmensen', role: 'Visual Design' },
  { name: 'Aaron Stickley', role: 'Visual Design' },
  { name: 'Ben Stone', role: 'Visual Design' },
  { name: 'Nathan Woods', role: 'Visual Design' },
  { name: 'Markell Allen', role: 'Graphic Design, Color Guard, Visual Design' },
  { name: 'Tom Padgett', role: 'Color Guard, Choreography' },
  { name: 'Eric Kruse', role: 'Percussion, Sound Design' },
  { name: 'Brady Hartness', role: 'Percussion, Sound Design' },
  { name: 'Omar Carmenates', role: 'Percussion, Sound Design' },
  { name: 'Steven Simmermon', role: 'Percussion, Sound Design' },
  { name: 'Jensen Thomassie', role: 'Percussion, Sound Design' },
  { name: 'Johnathon Jadvani', role: 'Percussion, Sound Design' },
  { name: 'Lindsay Vasko', role: 'Percussion' },
  { name: 'Taylor Davis', role: 'Percussion' },
  { name: 'Reed Kimmel', role: 'Sound Design' },
];
