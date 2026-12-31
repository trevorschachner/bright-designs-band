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

export default function Testimonials() {
  return (
    <section id="testimonials" className="plus-section bg-brand-midnight/95 text-white my-8 mx-2 md:mx-4 relative z-10 rounded-3xl overflow-hidden">
      <div className="plus-container relative z-10">
        <h2 className="plus-h2 mb-12 text-center !text-brand-sky">What directors say</h2>

        <div className="relative pb-16 md:pb-0 md:px-12 lg:px-16">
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
                          {testimonial.school}, {testimonial.state}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious className="left-[calc(50%-3rem)] md:-left-12 h-10 w-10 md:h-8 md:w-8 top-auto -bottom-14 translate-y-0 md:top-1/2 md:bottom-auto md:-translate-y-1/2 border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white focus-visible:ring-white focus-visible:ring-offset-brand-midnight" />
            <CarouselNext className="right-[calc(50%-3rem)] md:-right-12 h-10 w-10 md:h-8 md:w-8 top-auto -bottom-14 translate-y-0 md:top-1/2 md:bottom-auto md:-translate-y-1/2 border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white focus-visible:ring-white focus-visible:ring-offset-brand-midnight" />
          </Carousel>
        </div>
      </div>
    </section>
  )
}