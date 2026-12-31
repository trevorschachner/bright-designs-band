/**
 * Director testimonials. Shown in the home page carousel
 * (components/features/testimonials.tsx) and quoted on /about.
 */

export interface Testimonial {
  content: string
  author: string
  title: string
  school: string
  /** Two-letter state, shown after the school. */
  state: string
}

export const testimonials: Testimonial[] = [
  {
    content: "Professionalism, innovation, timeliness and the ability to listen, modify/adjust and grow with your program year to year has been a major part of our success. We have loved the entire process from idea to the state championship and welcome any chance to sing Brighton and Trevor's praises.",
    author: "Dr. Chris Lee",
    title: "Director of Bands",
    school: "Dreher High School",
    state: "SC"
  },
  {
    content: "Our show Spices, Perfumes, Toxins came together so quickly and this process has been one of the most fun I have ever been a part of. Creating competitive art as a team is truly difficult and this team was such a joy to work with and be around since we started this journey last January.",
    author: "Jared Kaufman",
    title: "Assistant Director of Bands",
    school: "Alpharetta HS",
    state: "GA"
  },
  {
    content: "A wind book that was perfectly constructed from top to bottom! The Bright Designs Team is the definition of professional and timely in all they do. The kids had a blast performing this music, and we had just as much fun teaching it.",
    author: "Dillon Watkins",
    title: "Director of Bands",
    school: "Houston County High School",
    state: "GA"
  },
  {
    content: "Bright Designs is a phenomenal choice for anyone in need of timely, professional and accomplished music arranging services. The quality of the entire product is always outstanding and they work hard to write to the needs of your program.",
    author: "Tyler Vandermeer",
    title: "Director of Bands",
    school: "Columbine High School",
    state: "CO"
  },
  {
    content: "Trevor and Brighton design cohesive shows that are achievable and engaging. They are flexible and will work with directors to craft a product suitable to individual programs strengths and needs.",
    author: "Kolman McMurphy",
    title: "Director of Bands",
    school: "Lexington HS",
    state: "SC"
  }
]
