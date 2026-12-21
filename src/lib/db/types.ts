import type { Product, Category, Coupon, Order } from "@/lib/types";
import type { StoreSettings } from "@/lib/data/store-settings";

export interface PushSubscriptionRecord {
  endpoint: string;
  keys: { p256dh: string; auth: string };
  /** Who turned it on, and on what device, for the settings list. */
  adminId: string;
  label: string;
  createdAt: string;
}

export interface PushState {
  vapid?: { publicKey: string; privateKey: string };
  subscriptions: PushSubscriptionRecord[];
}
import type { SiteContent } from "@/lib/content/types";

/**
 * The only thing the rest of the app knows about storage. Two
 * implementations exist: `supabase-backend` (production) and `file-backend`
 * (local demo mode when Supabase env vars are not set).
 */
export interface Db {
  readonly kind: "supabase" | "file";
  products: {
    list(): Promise<Product[]>;
    upsert(product: Product): Promise<void>;
    remove(id: string): Promise<void>;
  };
  categories: {
    list(): Promise<Category[]>;
    /** `sort` only matters when creating; omit it on updates to keep the current position. */
    upsert(category: Category, opts?: { sort?: number }): Promise<void>;
    remove(id: string): Promise<void>;
  };
  coupons: {
    list(): Promise<Coupon[]>;
    upsert(coupon: Coupon): Promise<void>;
    remove(id: string): Promise<void>;
  };
  settings: {
    get(): Promise<StoreSettings>;
    save(settings: StoreSettings): Promise<void>;
  };
  /** Order notifications: the server's push keys and the admins' phones that turned them on. Never public. */
  push: {
    get(): Promise<PushState>;
    save(state: PushState): Promise<void>;
  };
  content: {
    get(): Promise<Partial<SiteContent>>;
    save(content: Partial<SiteContent>): Promise<void>;
  };
  orders: {
    list(): Promise<Order[]>;
    get(idOrNumber: string): Promise<Order | null>;
    /** The order a checkout attempt already created, if any. */
    findByRequestId(requestId: string): Promise<Order | null>;
    upsert(order: Order): Promise<void>;
  };
}
