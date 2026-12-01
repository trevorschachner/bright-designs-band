"use client"

import { useRef, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm, useWatch } from "react-hook-form"
import * as z from "zod"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Loader2 } from "lucide-react"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Turnstile, type TurnstileHandle } from "@/components/forms/turnstile"

const inquiryFormSchema = z.object({
  name: z.string().trim().min(1, "Enter your name."),
  email: z.string().trim().email("Enter an email address like you@school.org."),
  school: z.string().trim().min(1, "Enter your school or organization."),
  showInterest: z.string(),
  bandSize: z.enum(["1-50", "51-100", "101-150", "150+"], {
    required_error: "Choose your band's size.",
  }),
  abilityLevel: z.enum(["1-2", "3-4", "5-6+"], {
    required_error: "Choose the difficulty your band plays well.",
  }),
  instrumentation: z.string().optional(),
  services: z.array(z.string()),
  message: z.string().optional(),
  referralSource: z.string().optional(),
  referralBandDirector: z.string().optional(),
})

type InquiryFormValues = z.infer<typeof inquiryFormSchema>

// What callers post to /api/contact: the form values plus the Turnstile token
// the route requires.
export type InquirySubmission = InquiryFormValues & { turnstileToken: string }

interface InquiryFormProps {
  showTitle?: string
  onSubmit: (data: InquirySubmission) => void | Promise<void>
  isLoading: boolean
  isGeneralInquiry?: boolean
  /** A send failure reported by the caller, shown above the submit button. */
  submitError?: string | null
}

const serviceItems = [
  { id: "wind-arranging", label: "Custom Wind Arranging" },
  { id: "program-coordination", label: "Full Program Coordination" },
  { id: "drill", label: "Drill and Visual Design" },
  { id: "choreography", label: "Choreography" },
  { id: "copyright", label: "Copyright Acquisition" },
  { id: "percussion", label: "Percussion Writing/Right-Sizing" },
  { id: "solos", label: "Solo Adjustments" },
  { id: "other", label: "Other (tell us in the notes)" },
]

// Shown when the spam check never produced a token (blocked by a privacy
// browser, an ad blocker or a school network) or the server rejected it.
export const VERIFICATION_HELP =
  "We couldn't confirm this came from a person. Reload the page and try again, or email us at hello@brightdesigns.band."

export function InquiryForm({ showTitle, onSubmit, isLoading, isGeneralInquiry, submitError }: InquiryFormProps) {
  const form = useForm<InquiryFormValues>({
    resolver: zodResolver(inquiryFormSchema),
    defaultValues: {
      name: "",
      email: "",
      school: "",
      showInterest: showTitle || "",
      services: [],
      instrumentation: "",
      message: "",
      referralSource: "",
      referralBandDirector: "",
    },
  })

  const turnstileRef = useRef<TurnstileHandle>(null)
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null)
  const [verificationMissing, setVerificationMissing] = useState(false)

  // Tokens are single-use, so the widget is reset after every attempt; on
  // success the callers unmount or navigate away, on failure the user can
  // retry with a fresh token.
  const submit = async (values: InquiryFormValues) => {
    // Submit is never pre-disabled: without a token, say why instead of
    // leaving a dead button. The server still verifies every token.
    if (turnstileToken === null) {
      setVerificationMissing(true)
      return
    }
    setVerificationMissing(false)
    try {
      await onSubmit({ ...values, turnstileToken: turnstileToken ?? "" })
    } finally {
      turnstileRef.current?.reset()
    }
  }

  const referralSource = useWatch({ control: form.control, name: "referralSource" })
  const showReferralBandDirector = referralSource === "band-director"

  // A general inquiry with nothing prefilled skips the topic field; the
  // notes field covers it.
  const showInterestField = !isGeneralInquiry || Boolean(showTitle)
  const showInterestLabel = isGeneralInquiry ? "What you're asking about" : "Show of interest"
  const formError = verificationMissing ? VERIFICATION_HELP : submitError

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} noValidate className="space-y-8">
        {showInterestField && (
        <FormField
          control={form.control}
          name="showInterest"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{showInterestLabel}</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  readOnly={!isGeneralInquiry}
                  className={isGeneralInquiry ? "" : "bg-muted"}
                />
              </FormControl>
            </FormItem>
          )}
        />
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Your name</FormLabel>
                <FormControl>
                  <Input autoComplete="name" placeholder="Jane Doe" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    placeholder="director@school.com"
                    {...field}
                    // A typo is flagged when the user leaves the field; an
                    // empty field waits for submit.
                    onBlur={() => {
                      field.onBlur()
                      if (field.value.trim()) void form.trigger("email")
                    }}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <FormField
          control={form.control}
          name="school"
          render={({ field }) => (
            <FormItem>
              <FormLabel>School or organization</FormLabel>
              <FormControl>
                <Input autoComplete="organization" placeholder="Anytown High School" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-6 wireframe-border-dashed border-t">
          <FormField
            control={form.control}
            name="bandSize"
            render={({ field }) => (
              <FormItem className="space-y-3">
                <FormLabel>Approximate band size</FormLabel>
                <FormControl>
                  <RadioGroup
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                    className="flex flex-col gap-0"
                  >
                    <FormItem className="flex min-h-10 items-center space-x-3 space-y-0">
                      <FormControl>
                        <RadioGroupItem className="border-muted-foreground text-brand-midnight" value="1-50" />
                      </FormControl>
                      <FormLabel className="flex-1 cursor-pointer py-2 font-normal">1-50 members</FormLabel>
                    </FormItem>
                    <FormItem className="flex min-h-10 items-center space-x-3 space-y-0">
                      <FormControl>
                        <RadioGroupItem className="border-muted-foreground text-brand-midnight" value="51-100" />
                      </FormControl>
                      <FormLabel className="flex-1 cursor-pointer py-2 font-normal">51-100 members</FormLabel>
                    </FormItem>
                    <FormItem className="flex min-h-10 items-center space-x-3 space-y-0">
                      <FormControl>
                        <RadioGroupItem className="border-muted-foreground text-brand-midnight" value="101-150" />
                      </FormControl>
                      <FormLabel className="flex-1 cursor-pointer py-2 font-normal">101-150 members</FormLabel>
                    </FormItem>
                    <FormItem className="flex min-h-10 items-center space-x-3 space-y-0">
                      <FormControl>
                        <RadioGroupItem className="border-muted-foreground text-brand-midnight" value="150+" />
                      </FormControl>
                      <FormLabel className="flex-1 cursor-pointer py-2 font-normal">150+ members</FormLabel>
                    </FormItem>
                  </RadioGroup>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="abilityLevel"
            render={({ field }) => (
              <FormItem className="space-y-3">
                <FormLabel>Music difficulty your band plays well</FormLabel>
                <FormControl>
                  <RadioGroup
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                    className="flex flex-col gap-0"
                  >
                    <FormItem className="flex min-h-10 items-center space-x-3 space-y-0">
                      <FormControl>
                        <RadioGroupItem className="border-muted-foreground text-brand-midnight" value="1-2" />
                      </FormControl>
                      <FormLabel className="flex-1 cursor-pointer py-2 font-normal">Grade 1–2</FormLabel>
                    </FormItem>
                    <FormItem className="flex min-h-10 items-center space-x-3 space-y-0">
                      <FormControl>
                        <RadioGroupItem className="border-muted-foreground text-brand-midnight" value="3-4" />
                      </FormControl>
                      <FormLabel className="flex-1 cursor-pointer py-2 font-normal">Grade 3–4</FormLabel>
                    </FormItem>
                    <FormItem className="flex min-h-10 items-center space-x-3 space-y-0">
                      <FormControl>
                        <RadioGroupItem className="border-muted-foreground text-brand-midnight" value="5-6+" />
                      </FormControl>
                      <FormLabel className="flex-1 cursor-pointer py-2 font-normal">Grade 5–6</FormLabel>
                    </FormItem>
                  </RadioGroup>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <FormField
          control={form.control}
          name="services"
          render={() => (
            <FormItem>
              <div className="mb-6 pt-6 wireframe-border-dashed border-t">
                <FormLabel className="text-lg wireframe-heading">Services (optional)</FormLabel>
                <FormDescription className="mt-2 text-muted-foreground">
                  Pick any you might want. Not sure yet? Leave them blank.
                </FormDescription>
              </div>
              {serviceItems.map(item => (
                <FormField
                  key={item.id}
                  control={form.control}
                  name="services"
                  render={({ field }) => {
                    return (
                      <FormItem
                        key={item.id}
                        className="flex min-h-10 flex-row items-center space-x-3 space-y-0"
                      >
                        <FormControl>
                          <Checkbox
                            className="border-muted-foreground data-[state=checked]:border-primary"
                            checked={field.value?.includes(item.id)}
                            onCheckedChange={checked => {
                              return checked
                                ? field.onChange([...field.value, item.id])
                                : field.onChange(
                                    field.value?.filter(
                                      value => value !== item.id
                                    )
                                  )
                            }}
                          />
                        </FormControl>
                        <FormLabel className="flex-1 cursor-pointer py-2 font-normal">
                          {item.label}
                        </FormLabel>
                      </FormItem>
                    )
                  }}
                />
              ))}
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="instrumentation"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Notes or questions (optional)</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Share instrumentation context, logistics, timelines, or anything else we should know."
                  className="resize-none"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="referralSource"
          render={({ field }) => (
            <FormItem>
              <FormLabel>How did you hear about us? (optional)</FormLabel>
              <Select 
                onValueChange={(value) => {
                  field.onChange(value);
                  if (value !== 'band-director') {
                    form.setValue('referralBandDirector', '');
                  }
                }} 
                defaultValue={field.value}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select an option" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="band-director">Another Band Director</SelectItem>
                  <SelectItem value="google">Google</SelectItem>
                  <SelectItem value="instagram">Instagram</SelectItem>
                  <SelectItem value="facebook">Facebook</SelectItem>
                  <SelectItem value="youtube">YouTube</SelectItem>
                  <SelectItem value="tiktok">TikTok</SelectItem>
                  <SelectItem value="word-of-mouth">Word of Mouth</SelectItem>
                  <SelectItem value="conference">Conference/Workshop</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        {showReferralBandDirector && (
          <FormField
            control={form.control}
            name="referralBandDirector"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Who referred you? (optional)</FormLabel>
                <FormControl>
                  <Input
                    placeholder="Band director's name or school"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        )}
        <div className="pt-10 mt-2 wireframe-border-dashed border-t">
          <Turnstile ref={turnstileRef} onToken={setTurnstileToken} className="mb-4" />
          {formError && (
            <p role="alert" className="mb-4 rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
              {formError}
            </p>
          )}
          <Button type="submit" disabled={isLoading} className="btn-wireframe-primary w-full h-12 text-sm uppercase tracking-wide">
            {isLoading ? (
              <span className="inline-flex items-center">
                <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Sending...
              </span>
            ) : (
              "Submit Inquiry"
            )}
          </Button>
          <p className="mt-3 text-center text-sm text-muted-foreground">
            By sending this you agree to our{" "}
            <Link href="/privacy" className="underline underline-offset-4 hover:text-foreground">
              Privacy Policy
            </Link>
            .
          </p>
        </div>
      </form>
    </Form>
  )
}
