export type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  sort_order: number;
  is_featured?: boolean;
  show_description_on_site?: boolean;
  display_on_site?: boolean;
  archived_at?: string | null;
};

export type CategoryImage = {
  id: string;
  category_id: string;
  url: string;
  is_current: boolean;
  sort_order: number;
  archived_at?: string | null;
  created_at?: string;
};

export type ProductImage = {
  id: string;
  product_id: string;
  url: string;
  alt: string | null;
  sort_order: number;
  archived_at?: string | null;
};

export type Product = {
  id: string;
  name: string;
  slug: string;
  description: string;
  gemstones: string[];
  symbolism: string;
  category_id: string | null;
  price: number;
  compare_at_price: number | null;
  colors: string[];
  sizes: string[];
  stock: number;
  status: "active" | "draft" | "archived";
  is_featured: boolean;
  is_new_arrival: boolean;
  is_bestseller: boolean;
  show_description_on_card?: boolean;
  show_symbolism_on_card?: boolean;
  archived_at?: string | null;
  archive_previous_status?: "active" | "draft" | null;
  created_at: string;
  category?: Category | null;
  product_images?: ProductImage[];
};

export type Review = {
  id: string;
  product_id: string;
  author_name: string;
  rating: number | null;
  title: string | null;
  body: string;
  approved: boolean;
  moderation_status: "pending" | "approved" | "rejected" | "unpublished";
  archived_at?: string | null;
  created_at: string;
  updated_at: string;
  product_name?: string | null;
};

export type SiteCommentType = "comment" | "feedback" | "suggestion" | "question";
export type SiteCommentStatus = "pending" | "published" | "rejected" | "unpublished";

export type SiteComment = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  comment_type: SiteCommentType;
  message: string;
  status: SiteCommentStatus;
  archived_at?: string | null;
  created_at: string;
  updated_at: string;
};

export type PublicSiteComment = Pick<
  SiteComment,
  "id" | "name" | "comment_type" | "message" | "created_at"
>;

export type Testimonial = {
  id: string;
  author_name: string;
  location: string | null;
  quote: string;
  rating: number;
  sort_order: number;
  is_published: boolean;
  archived_at?: string | null;
};

export type ShopEvent = {
  id: string;
  title: string;
  description: string | null;
  location: string | null;
  event_date: string | null;
  start_time: string | null;
  end_time: string | null;
  image_url: string | null;
  is_published: boolean;
  archived_at?: string | null;
};

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "ready_for_pickup"
  | "completed"
  | "cancelled";

export type Order = {
  id: string;
  order_number: string;
  customer_name: string;
  email: string;
  phone: string;
  address: string;
  notes: string | null;
  subtotal: number;
  shipping_fee: number;
  total: number;
  status: OrderStatus;
  payment_status: "unpaid" | "paid";
  payment_method: string | null;
  created_at: string;
  order_items?: OrderItem[];
};

export type OrderItem = {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  size: string | null;
  unit_price: number;
  quantity: number;
};

export type Inquiry = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string | null;
  message: string;
  product_id: string | null;
  product_name: string | null;
  size: string | null;
  quantity: number;
  status: "new" | "replied" | "closed";
  created_at: string;
};

export type CustomizationRequest = {
  id: string;
  name: string;
  email: string;
  phone: string;
  preferred_gemstones: string;
  bracelet_size: string | null;
  design_preferences: string | null;
  budget_range: string | null;
  additional_instructions: string | null;
  status: "new" | "in_discussion" | "quoted" | "accepted" | "declined" | "completed";
  created_at: string;
};

export type SiteContentMap = Record<string, string>;

export type ArchiveKind =
  | "products"
  | "categories"
  | "product_images"
  | "reviews"
  | "site_comments"
  | "testimonials"
  | "events"
  | "admins";

export type ArchiveEntry = {
  kind: ArchiveKind;
  id: string;
  title: string;
  detail: string;
  archived_at: string;
  image_url?: string | null;
  previous_status?: "active" | "draft" | null;
};
