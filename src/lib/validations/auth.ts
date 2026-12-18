import { z } from 'zod';

const passwordSchema = z.string()
  .min(8, 'Use at least 8 characters.')
  .regex(/[a-z]/, 'Add at least one lowercase letter.')
  .regex(/[A-Z]/, 'Add at least one uppercase letter.')
  .regex(/[0-9]/, 'Add at least one number.');

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address.'),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(1, 'This reset link is invalid or expired.'),
  email: z.string().trim().toLowerCase().email('This reset link is invalid or expired.'),
  password: passwordSchema,
  confirmPassword: z.string().min(1, 'Confirm your password.'),
}).superRefine((values, ctx) => {
  if (values.password !== values.confirmPassword) {
    ctx.addIssue({ code: 'custom', path: ['confirmPassword'], message: 'Your passwords do not match.' });
  }
});

export const signInSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address.'),
  password: z.string().min(1, 'Enter your password.'),
  rememberMe: z.boolean().optional(),
});

export const signUpSchema = z.object({
  givenName: z.string().trim().min(1, 'Enter your given name.').max(40),
  familyName: z.string().trim().min(1, 'Enter your family name.').max(40),
  email: z.string().trim().toLowerCase().email('Enter a valid email address.'),
  username: z.string().trim().min(3, 'Use at least 3 characters for your username.').max(30)
    .regex(/^[a-zA-Z0-9._-]+$/, 'Use letters, numbers, dots, underscores, or hyphens.'),
  affiliation: z.string().trim().min(1, 'Enter your affiliation.').max(120),
  country: z.string().trim().min(1, 'Choose your country.'),
  password: passwordSchema,
  repeatPassword: z.string().min(1, 'Confirm your password.'),
  notifications: z.boolean().optional(),
  terms: z.boolean().refine(Boolean, 'Accept the terms to create an account.'),
}).superRefine((values, ctx) => {
  if (values.password !== values.repeatPassword) {
    ctx.addIssue({ code: 'custom', path: ['repeatPassword'], message: 'Your passwords do not match.' });
  }
});

export const registerProfileSchema = z.object({
  idToken: z.string().min(1),
  name: z.string().trim().min(2).max(80),
  username: z.string().trim().min(3).max(30).regex(/^[a-zA-Z0-9._-]+$/),
  affiliation: z.string().trim().min(1).max(120),
  country: z.string().trim().min(1).max(80),
  selectedJournal: z.string().trim().min(1).max(140),
  requestedRole: z.enum(['AUTHOR', 'REVIEWER']),
  roles: z.array(z.enum(['reader', 'reviewer'])).max(2),
  interests: z.array(z.string().trim().min(1).max(60)).max(20),
  issueNotifications: z.boolean(),
  journalPrivacyConsent: z.boolean(),
  acceptedTerms: z.literal(true),
});

export type SignInValues = z.infer<typeof signInSchema>;
export type SignUpValues = z.infer<typeof signUpSchema>;
export type RegisterProfileValues = z.infer<typeof registerProfileSchema>;
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;
