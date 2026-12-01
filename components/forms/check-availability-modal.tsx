"use client"

import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { InquiryForm } from "@/components/forms/inquiry-form"
import { toast } from "@/lib/hooks/use-toast"
import { CheckCircle } from "lucide-react"
import { postContact } from "@/lib/page-trail"

interface CheckAvailabilityModalProps {
  showTitle: string
  triggerButton?: React.ReactNode
}

interface InquiryPayload {
  name: string;
  email: string;
  school: string;
  showInterest: string;
  bandSize: string;
  abilityLevel: string;
  instrumentation?: string;
  services: string[];
  message?: string;
}

export function CheckAvailabilityModal({ showTitle, triggerButton }: CheckAvailabilityModalProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const defaultTrigger = (
    <Button size="lg" className="w-full sm:w-auto">Ask about this show</Button>
  )

  const handleSubmit = async (data: InquiryPayload) => {
    setIsLoading(true)
    try {
      const response = await postContact({ ...data, type: 'inquiry', source: 'check-availability' })

      if (!response.ok) {
        throw new Error('Something went wrong')
      }

      // canvas-confetti is loaded on demand; a failed load must not fail the submit.
      void import("canvas-confetti").then(({ default: confetti }) => {
        const end = Date.now() + 1500
        const colors = ['#FFD230', '#45D4FF', '#1A244D'] // Electric Yellow, Clear Sky, Midnight
        ;(function frame() {
          confetti({
            particleCount: 2,
            angle: 60,
            spread: 55,
            origin: { x: 0 },
            colors,
          })
          confetti({
            particleCount: 2,
            angle: 120,
            spread: 55,
            origin: { x: 1 },
            colors,
          })
          if (Date.now() < end) {
            requestAnimationFrame(frame)
          }
        })()
      }).catch(() => {})

      toast({
        title: "Inquiry Submitted!",
        description: "Thank you for your interest. We'll get back to you within 24 hours.",
      })
      setSubmitted(true)
    } catch (error) {
      toast({
        title: "Submission Failed",
        description: "Could not submit your inquiry. Please try again later.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open)
    if (!open) {
      setSubmitted(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {triggerButton || defaultTrigger}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[625px] max-h-[90vh] overflow-y-auto">
        <DialogHeader className="border-b pb-6">
          <DialogTitle className="text-xl">Ask about {showTitle}</DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Tell us about your band and we&apos;ll get back to you within 24 hours to talk it through.
          </DialogDescription>
        </DialogHeader>
        <div className="py-6">
          {submitted ? (
            <div className="text-center space-y-6">
              <div className="flex justify-center">
                <CheckCircle className="w-12 h-12 text-success" />
              </div>
              <div>
                <h3 className="text-2xl font-heading font-semibold mb-2">We received your request!</h3>
                <p className="text-muted-foreground">
                  We&apos;ll follow up within 24 hours to talk through next steps for {showTitle}.
                </p>
              </div>
              <div className="text-left bg-muted/40 border border-muted rounded-xl p-4 space-y-3">
                <h4 className="font-heading font-semibold">What happens next?</h4>
                <ul className="list-disc pl-5 text-sm text-muted-foreground space-y-1">
                  <li>We confirm availability and timelines for your program.</li>
                  <li>We review show needs like instrumentation, difficulty, and services.</li>
                  <li>You receive next steps on scheduling, pricing, and deliverables.</li>
                </ul>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button onClick={() => handleOpenChange(false)}>Close</Button>
              </div>
            </div>
          ) : (
            <InquiryForm
              showTitle={showTitle}
              onSubmit={handleSubmit as any}
              isLoading={isLoading}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
