/**
 * Every service id a form has ever posted. The inquiry form now posts the
 * first group (the eight services of /services, lib/content/contact.ts). The
 * rest are ids from earlier versions of the forms: they stay valid so stored
 * submissions, old links and the guide-download form keep working.
 */
export type ServiceCategory = 
  // The services, as named on /services ('drill' and 'choreography' are below)
  | 'custom-music'
  | 'build-your-own'
  | 'resale'
  | 'aesthetic'
  | 'coordination'
  | 'judging'

  // Shows & Music
  | 'existing-show-purchase'
  | 'custom-show-creation'
  | 'music-arranging'
  | 'music-licensing'
  
  // Design & Visual
  | 'drill-design'
  | 'choreography'
  | 'visual-design'
  | 'costume-consultation'
  | 'wind-arranging'
  | 'program-coordination'
  | 'drill'
  
  // Production & Support
  | 'show-consultation'
  | 'rehearsal-support'
  | 'audio-production'
  | 'video-production'
  | 'copyright'
  | 'percussion'
  | 'solos'
  | 'visual-technique-guide'
  | 'guide'
  
  // Other
  | 'collaboration'
  | 'other';

export interface ContactFormData {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  services: ServiceCategory[]; // Changed to array for multi-select
  message: string;
  // Additional form fields
  school?: string;
  showInterest?: string;
  bandSize?: string;
  abilityLevel?: string;
  instrumentation?: string;
  source?: string;
  referralSource?: string;
  referralBandDirector?: string;
  /** Path the form was sent from, and the page before it. */
  pageUrl?: string;
  referrerUrl?: string;
}

export interface EmailNotificationData {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
}