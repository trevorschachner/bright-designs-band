/**
 * The Bright Designs team, as shown on /about.
 *
 * Every fact here came from the person, Trevor, or an existing bio. All four
 * follow Ryan's three-paragraph shape (what they do, background, how they work
 * and where they live); Ryan's is his own bio, edited for voice. Add to these when someone sends more; do not fill gaps
 * with guesses.
 */

export type TeamMember = {
  name: string;
  role: string;
  /**
   * Under /public/team. Each is the person's Google Workspace profile photo
   * (square, on the sky background). Absent: the card shows initials.
   */
  headshot?: string;
  /** Brand color for the card accent. */
  accent: 'electric' | 'sky' | 'turf' | 'midnight';
  /** One short, personal line under the role. */
  tagline: string;
  /** Full bio, one string per paragraph. */
  bio: string[];
};

export const team: TeamMember[] = [
  {
    name: 'Trevor Schachner',
    role: 'Co-Founder & CEO · Arranger, Visual Designer, Educator',
    headshot: '/team/trevor-schachner.jpg',
    accent: 'electric',
    tagline: 'Four summers on mellophone with Carolina Crown.',
    bio: [
      'Trevor writes wind parts and drill for high school bands. He plans the two together from the first draft.',
      'He grew up in Spartanburg, South Carolina, and studied engineering at the University of South Carolina with a minor in music. That’s where he met Brighton, and they started writing together their first year. He’s a horn player who marched mellophone with Carolina Crown for four summers, 2015 to 2018, and spent the last one learning trombone.',
      'He’s taught brass and visual at Legends, the Troopers and Spirit of Atlanta, and at high school bands from 20 students to Bands of America Grand National finalists. Trevor lives in Arlington, Virginia.',
    ],
  },
  {
    name: 'Brighton Barrineau',
    role: 'Co-Founder · Music + Visual Designer, Educator',
    headshot: '/team/brighton-barrineau.jpg',
    accent: 'sky',
    tagline: 'Marched Spirit of Atlanta, the Troopers and the Cadets.',
    bio: [
      'Brighton writes music and drill and leads visual and music clinics for high school bands. He and Trevor trade drafts on every wind book.',
      'He grew up near Charlotte and moved to Columbia for the University of South Carolina, where he minored in music and studied horn with JD Shaw. He marched mellophone with Spirit of Atlanta in 2014, the Troopers in 2017 and the Cadets in 2018 and 2019.',
      'He’s taught at Spirit of Atlanta and the Crossmen, and at high school bands around Columbia since 2015. Brighton still lives in Columbia, South Carolina.',
    ],
  },
  {
    name: 'Ryan Wilhite',
    role: 'Co-Founder · Program Coordinator, Visual Choreographer',
    headshot: '/team/ryan-wilhite.jpg',
    accent: 'turf',
    tagline: 'Assistant Visual Caption Head, Spirit of Atlanta.',
    bio: [
      'Ryan coordinates programs and writes visual choreography. He’s been on the instructional and design teams for Bands of America regional finalists and Grand National semifinalists, including Kennesaw Mountain, Alpharetta and Timber Creek.',
      'He marched three seasons with Carolina Crown (2012, 2014 and 2015), then taught with Legends, The Cavaliers and Spirit of Atlanta, where he was most recently Assistant Visual Caption Head. He’s from Florida and studied psychology at Florida State, where he marched four seasons in the Marching Chiefs, including an appearance at the Rose Bowl.',
      'As program coordinator, Ryan makes sure the music, the visual program and the theme tell one story. He puts together the design team for each band from the arrangers, drill writers and visual technicians he knows. He also judges and leads clinics on regional circuits. Ryan lives in Cumming, Georgia, with his partner, Josh, and their dog, Sulley.',
    ],
  },
  {
    name: 'Mark Shelton',
    role: 'Business Development · Drill Writer',
    headshot: '/team/mark-shelton.jpg',
    accent: 'midnight',
    tagline: 'Marched Madison Scouts, the Cadets and Carolina Crown.',
    bio: [
      'Mark writes drill and stages color guards. He joined Bright Designs in 2026 and also leads our business development.',
      'He marched with the Madison Scouts, the Cadets and Carolina Crown.',
      'He teaches at Carmel, Fishers and Rhythm X and works with other high school bands around Indianapolis. Mark lives in the Indianapolis area, where he’s working on a master’s degree in business.',
    ],
  },
];
