/**
 * The Bright Designs team, as shown on /about.
 *
 * DRAFT: bracketed text is a gap to fill in before this ships. Nothing in
 * brackets was confirmed; every unbracketed fact came from the person or an
 * existing bio. Ryan's bio is his own, unedited.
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
      'Trevor Schachner is a music arranger, visual designer and educator, and co-founded Bright Designs in 2017. He writes winds and drill for high school programs across the country, and every show starts from the same place: music and drill that fit the students in front of him, built around a story an audience can follow from the stands. [Add 2 or 3 programs or shows you are proudest of, eg: Alpharetta HS, Apollo Marching Theater.]',
      'Trevor grew up in Spartanburg, South Carolina, and spent four summers marching mellophone in the Carolina Crown hornline. Since then he has taught visual and music for high school bands around the country [and served on the visual staff at Spirit of Atlanta: confirm role and years].',
      'Outside of band, Trevor is a product manager in the technology industry, which is where Bright Designs gets its habit of clear timelines and quick turnarounds. He lives in Arlington, Virginia [with ___ / one personal detail: family, pets, what you do when you are not writing drill].',
    ],
  },
  {
    name: 'Brighton Barrineau',
    role: 'Co-Founder · Music + Visual Designer, Educator',
    headshot: '/brighton-barrineau-headshot.jpg',
    accent: 'sky',
    tagline: '[One short personal line, eg: where they marched or what they teach.]',
    bio: [
      'Brighton Barrineau is a music and visual designer, educator and co-founder of Bright Designs. [What Brighton writes for a show: winds, drill, percussion, or overall design, and how they approach it, in 1 or 2 sentences.]',
      '[Marching background: high school, college band, drum corps (corps and years), winter guard or indoor.] [Teaching: current or past programs and caption.]',
      '[Design highlights: 2 or 3 programs or results.] [Where Brighton lives, plus one personal detail.]',
    ],
  },
  {
    name: 'Ryan Wilhite',
    role: 'Co-Founder · Program Coordinator, Visual Choreographer',
    headshot: '/ryan-wilhite-headshot.jpg',
    accent: 'turf',
    tagline: 'Assistant Visual Caption Head, Spirit of Atlanta.',
    bio: [
      'Ryan Wilhite is an active marching arts educator, program coordinator, and visual choreographer whose work centers on theatrical clarity, dynamic staging, and student-centered performance. As a designer, clinician, and consultant, Ryan has contributed to elite scholastic programs across the country, serving on instructional and design teams for Bands of America (BOA) Regional Finalists and Grand National Semifinalists, including Kennesaw Mountain High School, Alpharetta High School, and Timber Creek High School. Whether developing a concept from the ground up or refining competitive pacing down the stretch, his focus remains on empowering performers to take the field with confidence, achieve measurable growth, and deliver engaging, memorable productions.',
      'Ryan’s background spans the highest levels of the marching activity as both a performer and an instructor. His drum corps journey includes three seasons as a marching member with Carolina Crown (2012, 2014, and 2015), providing the foundation for a distinguished instructional career with organizations such as Legends, The Cavaliers, and Spirit of Atlanta, where he most recently served as Assistant Visual Caption Head. A native of Florida, Ryan earned his Bachelor’s Degree in Psychology from Florida State University, where he performed for four seasons in the world-renowned FSU Marching Chiefs, highlighted by an appearance in the Rose Bowl.',
      'As a program coordinator and creative consultant, Ryan’s primary strength lies in connecting the dots—bridging musical arrangements, visual orchestration, and thematic motifs into a seamless, cohesive narrative. Leveraging a deep network of industry arrangers, drill writers, and visual technicians, he assembles tailored design teams that craft tasteful, story-driven productions designed to succeed on the scoresheet while resonating with audiences. Ryan serves as an active adjudicator and clinician across regional circuits. He currently resides in Cumming, Georgia, with his partner, Josh, and their dog, Sulley.',
    ],
  },
  {
    name: 'Mark Shelton',
    role: 'Business Development · Drill Writer',
    accent: 'midnight',
    tagline: '[One short personal line.]',
    bio: [
      'Mark Shelton leads business development at Bright Designs and writes drill for the team. For most directors, Mark is the first call: he watches the band’s latest show beforehand and comes with two or three ideas for the season ahead, then brings in the designers once a project takes shape.',
      '[Marching background: high school, college band, drum corps (corps and years).] [Drill-writing experience: how long, which programs, any solo clients.]',
      '[Teaching or other work, eg: OpenMarch, if Mark wants it mentioned.] [Where Mark lives, plus one personal detail.]',
    ],
  },
];
