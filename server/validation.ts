import { z } from 'zod';

const EMAIL_SCHEMA = z
  .string({ message: 'Enter a valid email address.' })
  .trim()
  .toLowerCase()
  .email('Enter a valid email address.')
  .max(254, 'Email address is too long.');

const STRONG_PASSWORD_SCHEMA = z
  .string({ message: 'Password is required.' })
  .min(8, 'Password must be at least 8 characters.')
  .max(128, 'Password must be at most 128 characters.')
  .refine(
    (val) => /[A-Za-z]/.test(val) && /\d/.test(val),
    'Password must include both letters and numbers.',
  );

const FULL_NAME_SCHEMA = z
  .string({ message: 'Enter your full name.' })
  .trim()
  .min(2, 'Full name must be at least 2 characters.')
  .max(100, 'Full name must be at most 100 characters.');

export const registerSchema = z
  .object({
    fullName: FULL_NAME_SCHEMA,
    email: EMAIL_SCHEMA,
    password: STRONG_PASSWORD_SCHEMA,
  })
  .strict();

export const loginSchema = z
  .object({
    email: EMAIL_SCHEMA,
    password: z
      .string({ message: 'Enter your password.' })
      .min(1, 'Enter your password.')
      .max(128, 'Password is too long.'),
  })
  .strict();

export const forgotPasswordSchema = z
  .object({
    email: EMAIL_SCHEMA,
  })
  .strict();

export const resetPasswordSchema = z
  .object({
    token: z
      .string({ message: 'Reset token is required.' })
      .trim()
      .min(16, 'Invalid or expired reset token.')
      .max(256, 'Invalid or expired reset token.'),
    password: STRONG_PASSWORD_SCHEMA,
  })
  .strict();

export const cartItemPayloadSchema = z
  .object({
    id: z.string().trim().min(1).max(80).optional(),
    productId: z.string().trim().min(1).max(80).optional(),
    name: z.string().trim().min(1).max(80).optional(),
    subtitle: z.string().trim().max(120).optional(),
    unitPrice: z.number().finite().nonnegative().optional(),
    quantity: z.number().int().min(1).max(99).default(1),
    imageUrl: z.string().trim().max(260).optional(),
    accentHex: z.string().trim().max(20).optional(),
    kind: z.enum(['product', 'custom-shake']).optional(),
    customLayers: z.array(z.string().trim().min(1).max(120)).max(20).optional(),
    officialUrl: z.string().trim().max(260).optional(),
  })
  .strict();

export const cartSyncSchema = z
  .object({
    items: z.array(cartItemPayloadSchema).max(50, 'Cart cannot exceed 50 line items.'),
  })
  .strict();

export const cartPatchSchema = z
  .object({
    delta: z.number().int().min(-99).max(99),
  })
  .strict();

export const recipeCreateSchema = z
  .object({
    title: z.string().trim().min(1).max(80).optional(),
    kind: z.enum(['parfait', 'shake']).optional(),
    layers: z
      .array(z.string().trim().min(1).max(120))
      .min(1, 'Select at least one valid parfait layer.')
      .max(20),
  })
  .strict();

export const checkoutCustomerSchema = z
  .object({
    fullName: FULL_NAME_SCHEMA,
    phone: z
      .string({ message: 'Enter a valid 10-digit mobile number.' })
      .trim()
      .transform((val) => val.replace(/\D/g, ''))
      .refine(
        (digits) => digits.length >= 10 && digits.length <= 13,
        'Enter a valid 10-digit mobile number.',
      ),
    address: z
      .string({ message: 'Enter a complete delivery address.' })
      .trim()
      .min(8, 'Enter a complete delivery address.')
      .max(240, 'Delivery address is too long.'),
    postalCode: z
      .string({ message: 'Enter a valid 6-digit Indian PIN code.' })
      .trim()
      .transform((val) => val.replace(/\D/g, ''))
      .refine((digits) => digits.length === 6, 'Enter a valid 6-digit Indian PIN code.'),
    paymentMethod: z.enum(['COD', 'UPI'], {
      message: 'Select a valid payment option.',
    }),
  })
  .strict();

export const orderSubmissionSchema = z
  .object({
    source: z.enum(['cart', 'builder']),
    items: z
      .array(cartItemPayloadSchema)
      .min(1, 'Your order must include at least one item.')
      .max(50, 'Order cannot exceed 50 line items.'),
    customer: checkoutCustomerSchema.optional(),
    customRecipe: z.array(z.string().trim().min(1).max(120)).max(20).optional(),
    clearCart: z.boolean().optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.source === 'cart' && !data.customer) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['customer'],
        message: 'Delivery details are required for checkout.',
      });
    }
  });

export interface FormattedValidationError {
  error: string;
  fieldErrors: Record<string, string>;
}

export function formatZodError(
  zodError: z.ZodError,
  fallbackMessage = 'Please check your input and try again.',
): FormattedValidationError {
  const fieldErrors: Record<string, string> = {};
  let hasUnexpectedField = false;

  for (const issue of zodError.issues) {
    if (issue.code === 'unrecognized_keys') {
      hasUnexpectedField = true;
      for (const key of issue.keys) {
        if (!fieldErrors[key]) {
          fieldErrors[key] = 'Field is not allowed.';
        }
      }
      continue;
    }

    const fieldKey =
      issue.path.length > 0 ? String(issue.path[issue.path.length - 1]) : 'form';
    if (!fieldErrors[fieldKey]) {
      fieldErrors[fieldKey] = issue.message || 'Invalid value.';
    }
  }

  return {
    error: hasUnexpectedField
      ? 'Request contains unsupported fields.'
      : fallbackMessage,
    fieldErrors,
  };
}
