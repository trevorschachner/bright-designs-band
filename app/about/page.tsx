
import { ArrowLeft, Users, Award, Target, ExternalLink } from "lucide-react"
import Image from "next/image"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import PageHero from "@/components/layout/page-hero"
import Testimonials from "@/components/features/testimonials"
import ClientsMap from "@/components/features/clients-map"
import { clients } from "@/lib/data/clients"
import { team, type TeamMember } from "@/lib/data/team"
import Link from "next/link"

const ACCENT: Record<TeamMember["accent"], { border: string; ring: string; text: string; bg: string }> = {
  electric: { border: "border-l-brand-electric", ring: "border-brand-electric/20", text: "text-brand-electric", bg: "bg-brand-electric/10" },
  sky: { border: "border-l-brand-sky", ring: "border-brand-sky/20", text: "text-brand-sky", bg: "bg-brand-sky/10" },
  turf: { border: "border-l-brand-turf", ring: "border-brand-turf/20", text: "text-brand-turf", bg: "bg-brand-turf/10" },
  midnight: { border: "border-l-brand-midnight", ring: "border-brand-midnight/20", text: "text-brand-midnight", bg: "bg-brand-midnight/10" },
}

function initials(name: string) {
  return name.split(" ").map((part) => part[0]).join("").slice(0, 2)
}

/** One team member: headshot and name beside the full bio; alternates sides on wide screens. */
function TeamBio({ member, flip }: { member: TeamMember; flip: boolean }) {
  const accent = ACCENT[member.accent]
  return (
    <Card className={`frame-card border-l-4 ${accent.border}`}>
      <CardContent className={`p-6 md:p-8 flex flex-col gap-6 md:gap-10 md:items-start ${flip ? "md:flex-row-reverse" : "md:flex-row"}`}>
        <div className="md:w-56 shrink-0 text-center">
          <div className={`w-36 h-36 rounded-full mx-auto mb-4 overflow-hidden border-4 ${accent.ring} shadow-lg relative`}>
            {member.headshot ? (
              <Image src={member.headshot} alt={member.name} fill className="object-cover" sizes="144px" />
            ) : (
              <div className={`w-full h-full flex items-center justify-center ${accent.bg} ${accent.text} text-4xl font-heading font-bold`}>
                {initials(member.name)}
              </div>
            )}
          </div>
          <h3 className="text-2xl font-bold mb-1 font-heading text-brand-midnight">{member.name}</h3>
          <p className={`${accent.text} font-medium uppercase tracking-wide text-xs mb-2`}>{member.role}</p>
          <p className="text-sm text-muted-foreground italic">{member.tagline}</p>
        </div>
        <div className="flex-1 space-y-4 text-muted-foreground leading-relaxed">
          {member.bio.map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

export default function AboutPage() {
  return (
    <div className="min-h-screen">
      {/* Page Header */}
      <PageHero
        title={<span className="text-brand-midnight">About Bright Designs</span>}
        subtitle="Friends who grew up in marching band, writing shows together since 2017."
      />

      {/* Mission & Values */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <Card className="frame-card border-t-4 border-t-brand-electric">
              <CardHeader className="text-center">
                <div className="w-16 h-16 bg-brand-electric/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Target className="w-8 h-8 text-brand-electric" />
                </div>
                <CardTitle className="font-heading">Our Mission</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground text-center">
                  To elevate marching band programs through innovative design and arrangements that inspire both
                  performers and audiences while fostering musical growth and creativity.
                </p>
              </CardContent>
            </Card>

            <Card className="frame-card border-t-4 border-t-brand-sky">
              <CardHeader className="text-center">
                <div className="w-16 h-16 bg-brand-sky/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Users className="w-8 h-8 text-brand-sky" />
                </div>
                <CardTitle className="font-heading">Student-Centered</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground text-center">
                  Every arrangement and show design is crafted with students in mind, ensuring appropriate difficulty
                  levels while challenging performers to reach their full potential.
                </p>
              </CardContent>
            </Card>

            <Card className="frame-card border-t-4 border-t-brand-turf">
              <CardHeader className="text-center">
                <div className="w-16 h-16 bg-brand-turf/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Award className="w-8 h-8 text-brand-turf" />
                </div>
                <CardTitle className="font-heading">Excellence</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground text-center">
                  We maintain the highest standards in musical arrangement, drill design, and customer service, ensuring
                  every project exceeds expectations.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Our Story */}
      <section className="py-16 relative overflow-hidden">
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold mb-8 text-brand-midnight font-heading text-center">Our Story</h2>
            <div className="prose prose-lg mx-auto text-muted-foreground">
              <p className="mb-6">
                Bright Designs started in 2017 as three friends writing shows for bands we knew. We all grew up marching,
                in high school, college bands and drum corps, and we wanted to give programs the kind of show we would have
                wanted to perform: music that fits the band in front of us, drill that&apos;s clean to teach, and a story the
                audience can follow from the stands.
              </p>
              <p className="mb-6">
                Today we write for over 25 schools a year. We still work the way we did at the start: you talk directly to the
                people writing your show, from the first call through the last rehearsal of the season.
              </p>
              <p>
                In 2026 Mark Shelton joined the team to lead business development and write drill, so more directors can
                start that conversation with us. [Confirm Mark&apos;s start date and how you want to describe his role here.]
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Team */}
      <section className="py-16">
        <div className="container mx-auto px-4 max-w-5xl">
          <h2 className="text-3xl font-bold mb-4 text-foreground font-heading text-center">Meet the Team</h2>
          <p className="text-xl text-muted-foreground text-center max-w-2xl mx-auto mb-12">
            The people who answer your email, take your calls and write your show.
          </p>
          <div className="space-y-8">
            {team.map((member, i) => (
              <TeamBio key={member.name} member={member} flip={i % 2 === 1} />
            ))}
          </div>
        </div>
      </section>

      {/* Why Us / Beliefs
      <section className="py-16 bg-muted/30 my-8 rounded-3xl container mx-auto px-4">
        <div className="">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4 text-foreground font-heading">Why Bright Designs</h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Your program deserves a design partner who actually cares. You&apos;ll get clear world-class design, realistic timelines, all that work for YOUR band.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl mx-auto">
            <Card className="bg-brand-midnight text-white border-none">
              <CardHeader>
                <CardTitle className="font-heading text-brand-electric text-2xl mb-2">Belief 1</CardTitle>
                <CardDescription className="text-gray-300 text-lg">A show will never be perfect—great programs iterate, refine, and keep growing.</CardDescription>
              </CardHeader>
            </Card>
            <Card className="bg-brand-electric text-brand-midnight border-none">
              <CardHeader>
                <CardTitle className="font-heading text-brand-midnight text-2xl mb-2">Belief 2</CardTitle>
                <CardDescription className="text-brand-midnight/80 text-lg font-medium">Design must serve students first—clarity, pacing, and achievable demand win seasons.</CardDescription>
              </CardHeader>
            </Card>
            <Card className="bg-brand-turf text-white border-none">
                <CardHeader>
                  <CardTitle className="font-heading text-white text-2xl mb-2">Belief 3</CardTitle>
                <CardDescription className="text-gray-300 text-lg">Communication beats chaos—predictable timelines and drafts reduce rehearsal stress.</CardDescription>
              </CardHeader>
            </Card>
            <Card className="bg-brand-sky text-brand-midnight border-none">
              <CardHeader>
                <CardTitle className="font-heading text-brand-midnight text-2xl mb-2">Belief 4</CardTitle>
                <CardDescription className="text-brand-midnight/80 text-lg font-medium">Details create outcomes—sound, staging, and effect work together to score.</CardDescription>
              </CardHeader>
            </Card>
          </div>
          <div className="text-center mt-8">
            <Button variant="outline" asChild>
              <Link href="/services#process">See our design process</Link>
            </Button>
          </div>
        </div>
      </section>
      */}

      {/* Stats */}
      <section className="py-16 bg-muted/30 rounded-2xl container mx-auto px-4 my-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold mb-4 text-foreground font-heading">By the Numbers</h2>
          <p className="text-xl text-muted-foreground">Our impact on marching band education</p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          <div>
            <div className="text-4xl font-heading font-bold text-brand-electric mb-2">10+</div>
            <div className="text-muted-foreground">Years Experience</div>
          </div>
          <div>
            <div className="text-4xl font-heading font-bold text-brand-sky mb-2">50+</div>
            <div className="text-muted-foreground">Custom Shows</div>
          </div>
          <div>
            <div className="text-4xl font-heading font-bold text-brand-turf mb-2">50+</div>
            <div className="text-muted-foreground">Schools Served</div>
          </div>
          <div>
            <div className="text-4xl font-heading font-bold text-brand-midnight mb-2">250+</div>
            <div className="text-muted-foreground">Arrangements</div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <div className="py-8" /> {/* Spacer to separate sections visually if needed, but Testimonials has its own padding */}
      <Testimonials />

      {/* Our Collaborators Section */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4 text-foreground font-heading">Our Colleagues</h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Talented professionals and partners we work with to create the best possible shows for your program.
            </p>
          </div>
          
          <div className="max-w-6xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                { name: "Nicole Davis", role: "Visual Design, Choreography" },
                { name: "Shane Barnes", role: "Visual Design, Choreography" },
                { name: "Hunter Dugie", role: "Visual Design, Program Coordination" },
                { name: "Richard Hinshaw", role: "Visual Design" },
                { name: "Bradley Klemmensen", role: "Visual Design" },
                { name: "Aaron Stickley", role: "Visual Design" },
                { name: "Ben Stone", role: "Visual Design" },
                { name: "Nathan Woods", role: "Visual Design" },
                { name: "Eric Kruse", role: "Percussion, Sound Design" },
                { name: "Brady Hartness", role: "Percussion, Sound Design" },
                { name: "Omar Carmenates", role: "Percussion, Sound Design" },
                { name: "Lindsay Vasko", role: "Percussion" },
                { name: "Taylor Davis", role: "Percussion" },
                { name: "Reed Kimmel", role: "Sound Design" },
                { name: "Steven Simmermon", role: "Percussion, Sound Design" },
                { name: "Jensen Thomassie", role: "Percussion, Sound Design" },
                { name: "Johnathon Jadvani", role: "Percussion, Sound Design" },
                { name: "Tom Padgett", role: "Color Guard, Choreography" },
                { name: "Markell Allen", role: "Graphic Design, Color Guard, Visual Design" }
              ].map((colleague: any, index) => (
                <div 
                  key={index}
                  className="group relative overflow-hidden rounded-xl bg-white border border-border p-6 hover:shadow-lg transition-all duration-300 hover:-translate-y-1"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center text-muted-foreground font-bold text-lg group-hover:bg-brand-electric group-hover:text-brand-midnight transition-colors">
                      {colleague.name.charAt(0)}
                    </div>
                    {colleague.link ? (
                      <Link href={colleague.link} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                      </Link>
                    ) : null}
                  </div>
                  <h3 className="font-bold text-lg text-foreground mb-2 group-hover:text-brand-midnight transition-colors">{colleague.name}</h3>
                  <p className="text-sm text-muted-foreground">{colleague.role}</p>
                  <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-brand-electric via-brand-sky to-brand-turf opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

    </div>
  )
}
