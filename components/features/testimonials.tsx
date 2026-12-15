"use client"

import { Card, CardContent } from "@/components/ui/card"
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel"
import { testimonials } from "@/lib/data/testimonials"

/**
 * The directors' quotes in a Midnight panel. `children` sits above them and
 * becomes the panel's opening; without it the heading does that job.
 */
export default function Testimonials({
  heading = "What directors say",
  children,
}: {
  heading?: string
  children?: React.ReactNode
}) {
  return (
    <section id="testimonials" className="plus-section bg-brand-midnight text-white my-8 mx-2 md:mx-4 relative z-10 rounded-3xl overflow-hidden">
      <div className="mx-auto max-w-[1240px] px-5 md:px-8 relative z-10">
        {children ? <div className="mb-14 md:mb-20">{children}</div> : null}
        <h2 className={children ? "mb-6 font-heading text-xl font-semibold text-white" : "plus-h2 mb-12 text-center !text-brand-sky"}>
          {heading}
        </h2>

        <div className="relative pb-16 md:pb-0">
          <Carousel
            opts={{
              align: "start",
              loop: true,
            }}
            className="w-full"
          >
            <CarouselContent className="-ml-2 md:-ml-4">
              {testimonials.map((testimonial, index) => (
                <CarouselItem
                  key={index}
                  className="pl-2 md:pl-4 basis-full md:basis-1/2 lg:basis-1/3"
                >
                  <Card className="h-full border-none bg-white/10 text-white">
                    <CardContent className="p-6 flex flex-col h-full">
                      <div className="flex-grow">
                        <blockquote className="text-base leading-relaxed text-white/90 mb-6">
                          &ldquo;{testimonial.content}&rdquo;
                        </blockquote>
                      </div>
                      <div className="border-t border-white/10 pt-4">
                        <div className="font-semibold text-white">
                          {testimonial.author}
                        </div>
                        <div className="text-sm text-brand-sky">
                          {testimonial.title}
                        </div>
                        <div className="text-sm text-white/70">
                          {testimonial.school}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious className="left-[calc(50%-3rem)] md:left-auto md:right-12 h-10 w-10 top-auto -bottom-14 translate-y-0 md:-top-[60px] md:bottom-auto border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white focus-visible:ring-white focus-visible:ring-offset-brand-midnight" />
            <CarouselNext className="right-[calc(50%-3rem)] md:right-0 h-10 w-10 top-auto -bottom-14 translate-y-0 md:-top-[60px] md:bottom-auto border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white focus-visible:ring-white focus-visible:ring-offset-brand-midnight" />
          </Carousel>
        </div>
      </div>
    </section>
  )
}