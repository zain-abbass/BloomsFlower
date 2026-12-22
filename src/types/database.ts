export type StockStatus = 'in_stock' | 'low_stock' | 'made_to_order' | 'out_of_stock';

export type DiscountType = 'percentage' | 'fixed_amount' | 'bundle' | 'free_delivery';

export type PaymentMethodKey = 'cod' | 'jazzcash' | 'easypaisa' | 'bank_transfer';

export type SettingGroup =
  | 'general'
  | 'contact'
  | 'social'
  | 'hero'
  | 'about'
  | 'delivery'
  | 'seo';

export interface AdminUserRecord {
  user_id: string;
  role: 'owner' | 'admin';
  is_active: boolean;
  notes: string | null;
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  category_id: string | null;
  name: string;
  slug: string;
  description: string | null;
  short_description: string | null;
  price: number;
  compare_at_price: number | null;
  images: string[];
  is_featured: boolean;
  is_available: boolean;
  is_active: boolean;
  stock_status: StockStatus;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface EventProject {
  id: string;
  title: string;
  slug: string;
  category: string;
  description: string | null;
  location: string | null;
  cover_image: string | null;
  gallery_images: string[];
  is_featured: boolean;
  is_published: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface GalleryImage {
  id: string;
  image_url: string;
  title: string | null;
  description: string | null;
  category: string | null;
  display_order: number;
  is_published: boolean;
  created_at: string;
}

export interface Deal {
  id: string;
  title: string;
  description: string | null;
  image_url: string | null;
  discount_type: DiscountType;
  discount_value: number | null;
  start_date: string | null;
  end_date: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface SiteSetting {
  id: string;
  setting_key: string;
  setting_group: SettingGroup;
  value: Record<string, unknown>;
  is_public: boolean;
  created_at: string;
  updated_at: string;
}

export interface PaymentSetting {
  id: string;
  payment_method: PaymentMethodKey;
  is_enabled: boolean;
  display_name: string;
  payment_instructions: string | null;
  account_holder_name: string | null;
  mobile_number: string | null;
  account_number: string | null;
  bank_name: string | null;
  account_title: string | null;
  iban: string | null;
  branch_name: string | null;
  receipt_whatsapp_number: string | null;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface PublicPaymentMethod {
  payment_method: PaymentMethodKey;
  display_name: string;
  payment_instructions: string | null;
  account_holder_name: string | null;
  mobile_number: string | null;
  account_number: string | null;
  bank_name: string | null;
  account_title: string | null;
  iban: string | null;
  branch_name: string | null;
  receipt_whatsapp_number: string | null;
}

export interface DashboardSummary {
  totalProducts: number | null;
  activeCategories: number | null;
  publishedEvents: number | null;
  activeDeals: number | null;
  galleryImagesCount: number | null;
  configuredSettingsCount: number | null;
  enabledPaymentsCount: number | null;
}

export interface ServiceResult<T> {
  data: T | null;
  error: string | null;
  unconfigured?: boolean;
}
