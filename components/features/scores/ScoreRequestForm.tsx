'use client'

import { useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Loader2 } from 'lucide-react'

import { VERIFICATION_HELP } from '@/components/forms/inquiry-form'
import { Turnstile, type TurnstileHandle } from '@/components/forms/turnstile'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { visitorAttribution } from '@/lib/page-trail'
import { SCORE_ROLE_LABELS, SCORE_ROLES } from '@/lib/validation/score-request'
import { openTab } from './tab'
import { withTimeout } from './timeout'

export const SCORE_ERROR = 'Something went wrong. Please try again later.'

// The server's limits (lib/validation/score-request.ts), with messages for the fields.
const MAX_NAME = 100
const MAX_SCHOOL = 150

const formSchema = z.object({
  name: z.string().trim().min(1, 'Enter your name.').max(MAX_NAME),
  email: z.string().trim().email('Enter an email address like you@school.org.'),
  school: z.string().trim().min(1, 'Enter your school or organization.').max(MAX_SCHOOL),
  role: z.enum(SCORE_ROLES, { error: 'Choose your role.' }),
  termsAgreed: z.literal(true, { error: 'Agree to the Terms of Use and Privacy Policy.' }),
})

type FormValues = z.input<typeof formSchema>
const FIELDS = ['name', 'email', 'school', 'role', 'termsAgreed'] as const

const linkClass = 'underline underline-offset-4'

/**
 * The perusal score form: POST /api/scores/request sets the score pass cookie,
 * then `onGranted` gets the tab opened for the score (null when the browser
 * blocked it).
 */
export function ScoreRequestForm({ submitLabel, onGranted }: { submitLabel: string; onGranted: (tab: Window | null) => void }) {
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { name: '', email: '', school: '', role: undefined, termsAgreed: false as unknown as true },
  })
  const turnstileRef = useRef<TurnstileHandle>(null)
  const sendingRef = useRef(false)
  const [token, setToken] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  /** Submitted before the spam check answered; said only until it does. */
  const [noToken, setNoToken] = useState(false)
  const message = error ?? (noToken && token === null ? VERIFICATION_HELP : null)

  async function send(values: z.output<typeof formSchema>, turnstileToken: string, tab: Window | null) {
    try {
      const request = JSON.stringify({ ...values, turnstileToken, ...(await visitorAttribution()) })
      // The body is read inside the time limit too.
      const { response, body } = await withTimeout(async (signal) => {
        const response = await fetch('/api/scores/request', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: request,
          signal,
        })
        return { response, body: response.ok ? null : await response.json() }
      })
      if (response.ok) return onGranted(tab)

      tab?.close()
      const fieldErrors: Record<string, string[] | undefined> = body.details?.fieldErrors ?? {}
      const refused = FIELDS.filter((field) => fieldErrors[field]?.length)
      for (const field of refused) form.setError(field, { message: fieldErrors[field]![0] })
      if (refused.length === 0) {
        setError(response.status === 429 ? body.error : body.error === 'Verification failed' ? VERIFICATION_HELP : SCORE_ERROR)
      }
    } catch {
      tab?.close()
      setError(SCORE_ERROR)
    } finally {
      sendingRef.current = false
      setSending(false)
      // A token can be redeemed once.
      turnstileRef.current?.reset()
    }
  }

  // Everything up to openTab() is synchronous: a tab opened after an await is
  // blocked as a popup, so react-hook-form's async handleSubmit only reports.
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sendingRef.current) return
    setError(null)
    setNoToken(false)
    const parsed = formSchema.safeParse(form.getValues())
    if (!parsed.success) return void form.handleSubmit(() => {})(event)
    if (token === null) return setNoToken(true)
    form.clearErrors()
    sendingRef.current = true
    setSending(true)
    void send(parsed.data, token, openTab())
  }

  return (
    <Form {...form}>
      <form onSubmit={submit} noValidate className="min-w-0 space-y-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Your name</FormLabel>
              <FormControl>
                <Input autoComplete="name" maxLength={MAX_NAME} {...field} />
              </FormControl>
              <FormMessage role="alert" />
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
                <Input type="email" inputMode="email" autoComplete="email" {...field} />
              </FormControl>
              <FormMessage role="alert" />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="school"
          render={({ field }) => (
            <FormItem>
              <FormLabel>School or organization</FormLabel>
              <FormControl>
                <Input autoComplete="organization" maxLength={MAX_SCHOOL} {...field} />
              </FormControl>
              <FormMessage role="alert" />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="role"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Role</FormLabel>
              <FormControl>
                <RadioGroup aria-label="Role" value={field.value ?? ''} onValueChange={field.onChange} className="grid-cols-2 gap-0">
                  {SCORE_ROLES.map((role, index) => (
                    <label key={role} className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
                      {/* The first option takes focus when no role was picked. */}
                      <RadioGroupItem ref={index === 0 ? field.ref : undefined} value={role} />
                      {SCORE_ROLE_LABELS[role]}
                    </label>
                  ))}
                </RadioGroup>
              </FormControl>
              <FormMessage role="alert" />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="termsAgreed"
          render={({ field }) => (
            <FormItem>
              <div className="flex min-h-11 items-center gap-3">
                <FormControl>
                  <Checkbox ref={field.ref} checked={field.value === true} onCheckedChange={(checked) => field.onChange(checked === true)} />
                </FormControl>
                {/* New tabs, so reading them does not lose what was typed. */}
                <FormLabel className="font-normal leading-relaxed">
                  I agree to the{' '}
                  <Link href="/terms" target="_blank" className={linkClass}>
                    Terms of Use
                  </Link>{' '}
                  and{' '}
                  <Link href="/privacy" target="_blank" className={linkClass}>
                    Privacy Policy
                  </Link>
                </FormLabel>
              </div>
              <FormMessage role="alert" />
            </FormItem>
          )}
        />
        {/* The widget is 300px: wider than the dialog on the narrowest phones. */}
        <Turnstile ref={turnstileRef} onToken={setToken} className="max-w-full overflow-x-auto" />
        {message && (
          <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
            {message}
          </p>
        )}
        <Button type="submit" size="lg" className="w-full" disabled={sending}>
          {sending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> Sending...
            </>
          ) : (
            submitLabel
          )}
        </Button>
      </form>
    </Form>
  )
}
