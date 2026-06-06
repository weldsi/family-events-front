export type ServiceCategoryRow = {
  id: string;
  name: string;
  slug: string;
};

export type ServicePackageRow = {
  id: string;
  serviceId: string;
  name: string;
  price: string;
  durationMinutes: number;
  maxGuests: number | null;
};

export type VendorSummary = {
  id: string;
  firstName: string;
  lastName: string;
  vendorProfile: {
    companyName: string;
  } | null;
};

export type ServiceCatalogItem = {
  id: string;
  vendorId: string;
  categoryId: string;
  title: string;
  description: string | null;
  city: string | null;
  basePrice: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  category: ServiceCategoryRow;
  packages: ServicePackageRow[];
  vendor: VendorSummary;
};

export type ServiceCatalogListResponse = {
  items: ServiceCatalogItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

export type CatalogSort = 'created_desc' | 'price_asc' | 'price_desc' | 'title_asc';
