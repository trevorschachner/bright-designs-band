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
  /** Under /public. Absent: the card shows initials until a headshot exists. */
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
    headshot: '/trevor-schachner-headshot.jpeg',
    accent: 'electric',
    tagline: 'Four summers on mellophone with Carolina Crown.',
    bio: [
      'Trevor Schachner is a music arranger, visual designer and educator, and the co-founder and CEO of Bright Designs. He writes winds and drill for high school programs across the country. Every show starts from the same place: music and drill that fit the students in front of him, built around a story an audience can follow from the stands.',
      'Trevor’s background is in drum corps. He grew up in Spartanburg, South Carolina, and spent four summers in the Carolina Crown hornline playing mellophone. Since then he has taught visual and music for high school bands around the country.',
      'Because Trevor writes both the music and the drill, the two are planned together from the first draft. Outside of band, he is a forward deployed engineer at CollegeVine. He lives in Arlington, Virginia.',
    ],
  },
  {
    name: 'Brighton Barrineau',
    role: 'Co-Founder · Music + Visual Designer, Educator',
    headshot: '/brighton-barrineau-headshot.jpg',
    accent: 'sky',
    tagline: 'Marched Spirit of Atlanta, the Troopers and the Cadets.',
    bio: [
      'Brighton Barrineau is a music and visual designer, educator and co-founder of Bright Designs. He writes music and drill for the programs Bright Designs serves, with one goal: a show the students can perform well and the audience remembers.',
      'Brighton’s background spans drum corps as both a performer and an instructor. He marched with Spirit of Atlanta in 2014, the Troopers in 2017 and the Cadets in 2018 and 2019, and studied horn at the University of South Carolina. He has since taught at a long list of drum corps, including Spirit of Atlanta and the Crossmen.',
      'Brighton also leads visual and music clinics for high school bands.',
    ],
  },
  {
    name: 'Ryan Wilhite',
    role: 'Co-Founder · Program Coordinator, Visual Choreographer',
    headshot: '/ryan-wilhite-headshot.jpg',
    accent: 'turf',
    tagline: 'Assistant Visual Caption Head, Spirit of Atlanta.',
    bio: [
      'Ryan Wilhite is a marching arts educator, program coordinator and visual choreographer. His work centers on theatrical clarity, staging and student-centered performance. As a designer, clinician and consultant, Ryan has served on instructional and design teams for Bands of America (BOA) Regional Finalists and Grand National Semifinalists, including Kennesaw Mountain High School, Alpharetta High School and Timber Creek High School. Whether he’s building a concept from the ground up or tightening pacing late in the season, his focus is the same: performers who take the field with confidence, grow over the season and deliver a show audiences remember.',
      'Ryan’s background spans drum corps as both a performer and an instructor. He marched three seasons with Carolina Crown (2012, 2014 and 2015), then taught with Legends, The Cavaliers and Spirit of Atlanta, where he most recently served as Assistant Visual Caption Head. A Florida native, Ryan earned his bachelor’s degree in psychology from Florida State University, where he marched four seasons in the FSU Marching Chiefs, including an appearance at the Rose Bowl.',
      'As a program coordinator, Ryan connects the music, the visual program and the show’s theme so the story holds together from opener to closer. He draws on a wide network of arrangers, drill writers and visual technicians to build the right design team for each program, with shows that succeed on the scoresheet and stay with audiences. Ryan is an active adjudicator and clinician across regional circuits. He lives in Cumming, Georgia, with his partner, Josh, and their dog, Sulley.',
    ],
  },
  {
    name: 'Mark Shelton',
    role: 'Business Development · Drill Writer',
    accent: 'midnight',
    tagline: 'Marched Madison Scouts, the Cadets and Carolina Crown.',
    bio: [
      'Mark Shelton leads business development at Bright Designs and writes drill for the team. For most directors, Mark is the first call: he watches the band’s latest show beforehand, comes with two or three ideas for the season ahead, and brings in the designers once a project takes shape.',
      'Mark’s background is in drum corps. He marched with the Madison Scouts, the Cadets and Carolina Crown.',
      'Today Mark teaches at Carmel, Fishers and Rhythm X, and works with many other high school programs.',
    ],
  },
];
