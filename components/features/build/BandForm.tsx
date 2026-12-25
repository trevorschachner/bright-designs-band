'use client'

import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { seasonChoices } from '@/lib/build/season'
import { cartActions } from '@/lib/build/use-cart'
import { gradeLabel } from '@/lib/display'
import { GRADE_BANDS, type GradeBand } from '@/lib/validation/enums'
import {
  BAND_SECTIONS,
  BAND_SECTION_LABELS,
  BUILD_SERVICES,
  BUILD_SERVICE_LABELS,
  type BandSection,
  type BuildPlan,
  type BuildService,
} from '@/lib/validation/show-requests'
import { Field, selectClass } from './fields'

/**
 * "Your band": who is asking and what the band is. Only a name, an email and
 * a school are needed to send; the rest helps us quote without a second
 * round of questions. Every change is saved to the cart as it is typed.
 */
export function BandForm({ plan, errors }: { plan: BuildPlan; errors: Record<string, string> }) {
  const set = (patch: Partial<BuildPlan>) => cartActions.setPlan(patch)
  const seasons = [...new Set([plan.season, ...seasonChoices()])].sort()

  const setCount = (section: BandSection, value: string) => {
    const n = value === '' ? null : Math.min(999, Math.max(0, Math.floor(Number(value))))
    set({ bandSize: { ...plan.bandSize, [section]: n === null || Number.isNaN(n) ? null : n } })
  }
  const toggleService = (service: BuildService, on: boolean) =>
    set({ services: on ? [...new Set([...plan.services, service])] : plan.services.filter((s) => s !== service) })

  return (
    <div className="space-y-10">
      <fieldset className="space-y-5">
        <legend className="font-heading text-xl font-bold text-foreground">About you</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="plan-name" label="Your name" error={errors['plan.name']}>
            <Input
              id="plan-name"
              autoComplete="name"
              value={plan.name}
              onChange={(event) => set({ name: event.target.value })}
              maxLength={200}
              aria-invalid={Boolean(errors['plan.name'])}
              aria-describedby={errors['plan.name'] ? 'plan-name-error' : undefined}
            />
          </Field>
          <Field id="plan-email" label="Email" error={errors['plan.email']}>
            <Input
              id="plan-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="director@school.com"
              value={plan.email}
              onChange={(event) => set({ email: event.target.value })}
              maxLength={320}
              aria-invalid={Boolean(errors['plan.email'])}
              aria-describedby={errors['plan.email'] ? 'plan-email-error' : undefined}
            />
          </Field>
          <Field id="plan-school" label="School or group" error={errors['plan.school']}>
            <Input
              id="plan-school"
              autoComplete="organization"
              value={plan.school}
              onChange={(event) => set({ school: event.target.value })}
              maxLength={200}
              aria-invalid={Boolean(errors['plan.school'])}
              aria-describedby={errors['plan.school'] ? 'plan-school-error' : undefined}
            />
          </Field>
          <Field id="plan-role" label="Your role" optional>
            <Input
              id="plan-role"
              autoComplete="organization-title"
              placeholder="Band director"
              value={plan.directorRole}
              onChange={(event) => set({ directorRole: event.target.value })}
              maxLength={128}
            />
          </Field>
        </div>
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="font-heading text-xl font-bold text-foreground">Your band</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="plan-season" label="Season" hint="The fall this show is for.">
            <select id="plan-season" className={selectClass} value={plan.season} onChange={(event) => set({ season: event.target.value })}>
              {seasons.map((season) => (
                <option key={season} value={season}>
                  Fall {season}
                </option>
              ))}
            </select>
          </Field>
          <Field id="plan-level" label="Level" optional>
            <select
              id="plan-level"
              className={selectClass}
              value={plan.level ?? ''}
              onChange={(event) => set({ level: (event.target.value || null) as GradeBand | null })}
            >
              <option value="">Not sure</option>
              {GRADE_BANDS.map((grade) => (
                <option key={grade} value={grade}>
                  {gradeLabel(grade)}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div>
          <p className="text-sm font-medium text-foreground">
            Marching members <span className="font-normal text-muted-foreground">(optional, a guess is fine)</span>
          </p>
          <div className="mt-2 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {BAND_SECTIONS.map((section) => (
              <Field key={section} id={`plan-size-${section}`} label={BAND_SECTION_LABELS[section]}>
                <Input
                  id={`plan-size-${section}`}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={999}
                  value={plan.bandSize[section] ?? ''}
                  onChange={(event) => setCount(section, event.target.value)}
                />
              </Field>
            ))}
          </div>
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="font-heading text-xl font-bold text-foreground">What you need from us</legend>
        <p className="text-sm text-muted-foreground">Tick everything you want quoted. Music and drill are separate services.</p>
        <ul className="grid gap-3 sm:grid-cols-2">
          {BUILD_SERVICES.map((service) => {
            const id = `plan-service-${service}`
            const { label, hint } = BUILD_SERVICE_LABELS[service]
            return (
              <li key={service} className="flex items-start gap-3 rounded-lg border border-border p-3">
                <Checkbox
                  id={id}
                  checked={plan.services.includes(service)}
                  onCheckedChange={(checked) => toggleService(service, checked === true)}
                  className="mt-0.5 h-5 w-5"
                />
                <label htmlFor={id} className="cursor-pointer text-sm leading-snug">
                  <span className="font-medium text-foreground">{label}</span>
                  {hint && <span className="block text-muted-foreground">{hint}</span>}
                </label>
              </li>
            )
          })}
        </ul>
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="font-heading text-xl font-bold text-foreground">Timing</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="plan-runtime" label="Target show length" optional hint="For example 7:30.">
            <Input id="plan-runtime" value={plan.targetRuntime} onChange={(event) => set({ targetRuntime: event.target.value })} maxLength={40} />
          </Field>
          <Field id="plan-deadline" label="When you need the music" optional hint="The date you plan to start teaching it.">
            <Input id="plan-deadline" type="date" value={plan.deadline} onChange={(event) => set({ deadline: event.target.value })} />
          </Field>
        </div>
        <Field id="plan-notes" label="Anything else we should know" optional>
          <Textarea
            id="plan-notes"
            value={plan.notes}
            onChange={(event) => set({ notes: event.target.value })}
            maxLength={5000}
            rows={4}
            placeholder="The show idea, strong and thin sections, your circuit, what last year was like."
          />
        </Field>
      </fieldset>
    </div>
  )
}
