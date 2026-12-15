import { z } from "zod";

export const FacingValues = [
  "NORTH",
  "SOUTH",
  "EAST",
  "WEST",
  "NORTH_EAST",
  "NORTH_WEST",
  "SOUTH_EAST",
  "SOUTH_WEST",
] as const;

export const UnitStatusValues = ["AVAILABLE", "ON_HOLD", "BOOKED"] as const;

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .max(100),
  role: z.enum(["BUILDER", "BUYER"], {
    errorMap: () => ({ message: "Role must be BUILDER or BUYER" }),
  }),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

export const updateAccountSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Account name must be at least 2 characters")
    .max(80, "Account name must be at most 80 characters"),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z
      .string()
      .min(6, "New password must be at least 6 characters")
      .max(100, "New password must be at most 100 characters"),
    confirmPassword: z.string().min(1, "Please confirm your new password"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "New passwords do not match",
    path: ["confirmPassword"],
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: "New password must be different from your current password",
    path: ["newPassword"],
  });

export const projectSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Project name must be at least 2 characters")
    .max(120),
  city: z.string().trim().min(2, "City is required").max(80),
  area: z.string().trim().min(2, "Area / locality is required").max(120),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters")
    .max(2000),
  possessionDate: z.string().refine((val) => !Number.isNaN(Date.parse(val)), {
    message: "Please provide a valid possession date",
  }),
  coverImage: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null))
    .refine(
      (v) => {
        if (!v) return true;
        try {
          const parsed = new URL(v);
          return parsed.protocol === "http:" || parsed.protocol === "https:";
        } catch {
          return v.startsWith("/");
        }
      },
      { message: "Cover image must be a valid URL or relative path" }
    ),
});

export const towerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Tower name is required")
    .max(60),
  code: z
    .string()
    .trim()
    .min(1, "Tower code is required (e.g. A, B, T1)")
    .max(10)
    .transform((v) => v.toUpperCase().replace(/[^A-Z0-9]/g, ""))
    .refine((v) => v.length >= 1, {
      message: "Tower code must contain alphanumeric characters",
    }),
});

export const generateUnitsSchema = z.object({
  floors: z.coerce
    .number()
    .int("Floors must be a whole number")
    .min(1, "Floors must be at least 1")
    .max(100, "Maximum 100 floors allowed per generation"),
  unitsPerFloor: z.coerce
    .number()
    .int("Units per floor must be a whole number")
    .min(1, "Units per floor must be at least 1")
    .max(30, "Maximum 30 units per floor allowed"),
  defaultBhk: z.coerce
    .number()
    .int()
    .refine((v) => [1, 2, 3].includes(v), {
      message: "BHK must be 1, 2, or 3",
    })
    .default(2),
  defaultCarpetArea: z.coerce
    .number()
    .finite("Carpet area must be a valid number")
    .min(50, "Carpet area must be at least 50 sq ft")
    .max(20000, "Carpet area cannot exceed 20,000 sq ft")
    .default(950),
  defaultPrice: z.coerce
    .number()
    .finite("Unit price must be a valid number")
    .min(1000, "Unit price must be at least ₹1,000")
    .max(1000000000, "Unit price exceeds allowed maximum")
    .default(7500000),
  defaultFacing: z.enum(FacingValues).default("EAST"),
});

export const unitUpdateSchema = z
  .object({
    bhk: z.coerce
      .number()
      .int()
      .refine((v) => [1, 2, 3].includes(v), {
        message: "BHK configuration must be 1, 2, or 3",
      })
      .optional(),
    carpetArea: z.coerce
      .number()
      .finite("Carpet area must be a valid number")
      .min(50, "Carpet area must be at least 50 sq ft")
      .max(20000, "Carpet area cannot exceed 20,000 sq ft")
      .optional(),
    price: z.coerce
      .number()
      .finite("Unit price must be a valid number")
      .min(1000, "Unit price must be at least ₹1,000")
      .max(1000000000, "Unit price exceeds allowed maximum")
      .optional(),
    facing: z.enum(FacingValues).optional(),
    status: z.enum(UnitStatusValues).optional(),
  })
  .refine(
    (data) => Object.values(data).some((val) => val !== undefined),
    { message: "Provide at least one unit field to update" }
  );
