export type UserRole = "FARMER" | "DEALER" | "ADMIN";
export type VerificationStatus = "Unverified" | "Pending" | "Verified" | "Rejected";
export type LotStatus = "Available" | "Reserved" | "Sold";
export type OfferStatus = "Pending" | "Countered" | "Accepted" | "Rejected" | "Withdrawn";
export type DealStatus = "Accepted" | "Picked Up & Paid" | "Completed" | "Cancelled";

export interface UserProfile {
  id: string;
  name: string;
  email?: string;
  role: UserRole | string;
  phone?: string | null;
  district: string;
  state: string;
  villageOrCity?: string | null;
  bio?: string | null;
  isActive: boolean;
  verificationStatus: VerificationStatus | string;
  kisanId?: string | null;
  farmSizeAcres?: number | null;
  primaryCrops?: string | null;
  mandiLicense?: string | null;
  gstNumber?: string | null;
  businessName?: string | null;
  kycDocRef?: string | null;
  kycNotes?: string | null;
  verifiedAt?: string | null;
  trustScore: number;
  trustVerificationPts: number;
  trustDealsPts: number;
  trustRatingPts: number;
  avgPaymentRating: number;
  avgPickupRating: number;
  avgQualityRating: number;
  completedDealsCount: number;
  reviewsCount: number;
  createdAt?: string;
  _count?: {
    cropLots?: number;
    offers?: number;
  };
}

export interface OfferItem {
  id: string;
  lotId: string;
  dealerId: string;
  offerPrice: number;
  quantity: number;
  pickupDate: string;
  notes?: string | null;
  counterPrice?: number | null;
  counterNotes?: string | null;
  status: OfferStatus | string;
  createdAt: string;
  updatedAt: string;
  dealer?: Partial<UserProfile>;
  lot?: CropLotItem;
  deal?: { id: string; status: string } | null;
}

export interface CropLotItem {
  id: string;
  farmerId: string;
  cropName: string;
  category: string;
  quantity: number;
  unit: string;
  grade: string;
  harvestDate: string;
  mandiBenchmarkPrice: number;
  askingPrice: number;
  district: string;
  description: string;
  status: LotStatus | string;
  createdAt: string;
  updatedAt: string;
  farmer?: Partial<UserProfile>;
  offers?: OfferItem[];
}

export interface ReviewItem {
  id: string;
  dealId: string;
  reviewerId: string;
  revieweeId: string;
  paymentPromptness: number;
  onTimePickup: number;
  qualityAccuracy: number;
  overallRating: number;
  comment: string;
  createdAt: string;
  updatedAt: string;
  reviewer?: Partial<UserProfile>;
  reviewee?: Partial<UserProfile>;
  deal?: {
    id: string;
    agreedPrice?: number;
    quantity?: number;
    unit?: string;
    lot?: { cropName: string };
  };
}

export interface DealItem {
  id: string;
  lotId: string;
  offerId: string;
  farmerId: string;
  dealerId: string;
  agreedPrice: number;
  mandiBenchmarkPrice: number;
  quantity: number;
  unit: string;
  totalAmount: number;
  profitSaved: number;
  pickupDate: string;
  status: DealStatus | string;
  paymentRef?: string | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  lot?: Partial<CropLotItem>;
  farmer?: Partial<UserProfile>;
  dealer?: Partial<UserProfile>;
  reviews?: ReviewItem[];
}
