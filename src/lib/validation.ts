import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters"),
  email: z.string().trim().email("Valid email is required").toLowerCase(),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.enum(["FARMER", "DEALER"]),
  phone: z.string().trim().min(7, "Phone number is required").max(20).optional().or(z.literal("")),
  district: z.string().trim().min(2, "District is required"),
  state: z.string().trim().min(2, "State is required"),
  villageOrCity: z.string().trim().optional().or(z.literal("")),
  bio: z.string().trim().max(500).optional().or(z.literal("")),
  kisanId: z.string().trim().optional().or(z.literal("")),
  farmSizeAcres: z.coerce.number().min(0).optional().nullable(),
  primaryCrops: z.string().trim().optional().or(z.literal("")),
  mandiLicense: z.string().trim().optional().or(z.literal("")),
  gstNumber: z.string().trim().optional().or(z.literal("")),
  businessName: z.string().trim().optional().or(z.literal("")),
  kycDocRef: z.string().trim().optional().or(z.literal("")),
  submitKycNow: z.boolean().optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Valid email is required").toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).optional(),
  phone: z.string().trim().max(20).optional().nullable(),
  district: z.string().trim().min(2).optional(),
  state: z.string().trim().min(2).optional(),
  villageOrCity: z.string().trim().optional().nullable(),
  bio: z.string().trim().max(500).optional().nullable(),
  kisanId: z.string().trim().optional().nullable(),
  farmSizeAcres: z.coerce.number().min(0).optional().nullable(),
  primaryCrops: z.string().trim().optional().nullable(),
  mandiLicense: z.string().trim().optional().nullable(),
  gstNumber: z.string().trim().optional().nullable(),
  businessName: z.string().trim().optional().nullable(),
  kycDocRef: z.string().trim().optional().nullable(),
  kycNotes: z.string().trim().max(500).optional().nullable(),
  submitForVerification: z.boolean().optional(),
  verificationStatus: z.enum(["Unverified", "Pending", "Verified", "Rejected"]).optional(),
  isActive: z.boolean().optional(),
});

export const cropLotCreateSchema = z.object({
  cropName: z.string().trim().min(2, "Crop name is required"),
  category: z.enum(["Grains", "Pulses", "Vegetables", "Fruits", "Oilseeds", "Spices"]),
  quantity: z.coerce.number().positive("Quantity must be positive"),
  unit: z.enum(["Quintal", "Kg", "Ton"]),
  grade: z.enum(["A", "B", "C"]),
  harvestDate: z.string().min(1, "Harvest date is required"),
  mandiBenchmarkPrice: z.coerce.number().positive("Mandi benchmark price must be positive"),
  askingPrice: z.coerce.number().positive("Asking price must be positive"),
  district: z.string().trim().min(2, "District is required").optional(),
  description: z.string().trim().min(5, "Description must be at least 5 characters").max(1000),
});

export const cropLotUpdateSchema = z.object({
  cropName: z.string().trim().min(2).optional(),
  category: z.enum(["Grains", "Pulses", "Vegetables", "Fruits", "Oilseeds", "Spices"]).optional(),
  quantity: z.coerce.number().positive().optional(),
  unit: z.enum(["Quintal", "Kg", "Ton"]).optional(),
  grade: z.enum(["A", "B", "C"]).optional(),
  harvestDate: z.string().min(1).optional(),
  mandiBenchmarkPrice: z.coerce.number().positive().optional(),
  askingPrice: z.coerce.number().positive().optional(),
  district: z.string().trim().min(2).optional(),
  description: z.string().trim().min(5).max(1000).optional(),
  status: z.enum(["Available", "Reserved", "Sold"]).optional(),
});

export const offerCreateSchema = z.object({
  lotId: z.string().min(1, "Crop lot ID is required"),
  offerPrice: z.coerce.number().positive("Offer price must be positive"),
  quantity: z.coerce.number().positive("Quantity must be positive"),
  pickupDate: z.string().min(1, "Pickup date is required"),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
});

export const offerUpdateSchema = z.object({
  action: z.enum(["EDIT", "ACCEPT", "COUNTER", "REJECT", "WITHDRAW"]).optional(),
  offerPrice: z.coerce.number().positive().optional(),
  quantity: z.coerce.number().positive().optional(),
  pickupDate: z.string().optional(),
  notes: z.string().trim().max(500).optional().nullable(),
  counterPrice: z.coerce.number().positive().optional(),
  counterNotes: z.string().trim().max(500).optional().nullable(),
});

export const dealUpdateSchema = z.object({
  status: z.enum(["Accepted", "Picked Up & Paid", "Completed", "Cancelled"]),
  paymentRef: z.string().trim().max(120).optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
});

export const reviewCreateSchema = z.object({
  dealId: z.string().min(1, "Deal ID is required"),
  paymentPromptness: z.coerce.number().int().min(1).max(5),
  onTimePickup: z.coerce.number().int().min(1).max(5),
  qualityAccuracy: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(3, "Comment is required").max(800),
});

export const reviewUpdateSchema = z.object({
  paymentPromptness: z.coerce.number().int().min(1).max(5).optional(),
  onTimePickup: z.coerce.number().int().min(1).max(5).optional(),
  qualityAccuracy: z.coerce.number().int().min(1).max(5).optional(),
  comment: z.string().trim().min(3).max(800).optional(),
});
