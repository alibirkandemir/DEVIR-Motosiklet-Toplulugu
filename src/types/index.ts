import type { PaintSchemaMap } from "@/lib/constants";

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  avatarUrl: string | null;
  bio?: string | null;
  bikeInfo?: string | null;
  ridingStyle?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  locationLabel?: string | null;
  ridingStatus?: string | null;
  isLocationVisible?: boolean;
  lastLocationAt?: string | null;
  role: "USER" | "ADMIN";
  preferredLang: "tr" | "en";
  isBanned: boolean;
  createdAt: string;
}

export interface ListingSeller {
  id: string;
  fullName: string;
  phone?: string;
  city: string;
  avatarUrl: string | null;
  bio?: string | null;
  bikeInfo?: string | null;
  ridingStyle?: string | null;
  ridingStatus?: string | null;
  locationLabel?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  isLocationVisible?: boolean;
  lastLocationAt?: string | null;
  createdAt: string;
}

export interface ListingItem {
  id: string;
  userId: string;
  category: "MOTORCYCLE";
  brand: string;
  model: string;
  title: string;
  description: string;
  price: number;
  year: number;
  km: number;
  engineCc: number;
  horsepower: number;
  fuelType: string;
  transmission: string;
  color: string;
  city: string;
  district: string;
  paintSchema: PaintSchemaMap | Record<string, string>;
  images: string[];
  videoUrl?: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED" | "SOLD";
  rejectionReason?: string | null;
  isUrgent: boolean;
  isFeatured: boolean;
  createdAt: string;
  updatedAt: string;
  user: ListingSeller;
  offers?: { id: string; amount: number; status: string }[];
  _count?: {
    favorites?: number;
    offers?: number;
  };
}

export interface PostAuthor {
  id: string;
  fullName: string;
  city: string;
  avatarUrl: string | null;
  bikeInfo?: string | null;
  ridingStyle?: string | null;
  ridingStatus?: string | null;
}

export interface PostCommentItem {
  id: string;
  postId: string;
  userId: string;
  content: string;
  createdAt: string;
  user: {
    id: string;
    fullName: string;
    avatarUrl: string | null;
    bikeInfo?: string | null;
  };
}

export interface PostItem {
  id: string;
  userId: string;
  content: string;
  imageUrl?: string | null;
  bikeTag?: string | null;
  location?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  createdAt: string;
  updatedAt: string;
  user: PostAuthor;
  likedByMe: boolean;
  likesCount: number;
  commentsCount: number;
  comments: PostCommentItem[];
}

export interface RiderLocationItem {
  id: string;
  fullName: string;
  city: string;
  avatarUrl: string | null;
  bio?: string | null;
  bikeInfo?: string | null;
  ridingStyle?: string | null;
  ridingStatus?: string | null;
  locationLabel?: string | null;
  latitude: number;
  longitude: number;
  lastLocationAt?: string | null;
  listingsCount: number;
  followersCount: number;
}
