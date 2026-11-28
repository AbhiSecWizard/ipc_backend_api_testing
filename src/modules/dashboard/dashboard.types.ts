
export interface DateRange {
  from: Date;
  to: Date;
}

export interface DashboardOverview {
  customers: {
    total: number;
    active: number;
  };

  bookings: {
    total: number;
    pending: number;
    confirmed: number;
    inProgress: number;
    completed: number;
    cancelled: number;
  };

  revenue: {
    total: number;
    outstanding: number;
  };

  technicians: {
    active: number;
  };

  inventory: {
    lowStock: number;
  };
}

export interface BookingStatistics {
  total: number;
  byStatus: Record<string, number>;
  daily: Array<{
    date: string;
    count: number;
  }>;
}

export interface RevenueStatistics {
  totalRevenue: number;
  totalOutstanding: number;
  daily: Array<{
    date: string;
    revenue: number;
  }>;
}

export interface ServiceStatistics {
  totalBookings: number;
  services: Array<{
    serviceId: string;
    serviceName: string;
    bookingCount: number;
    revenue: number;
  }>;
}

export interface RecentActivity {
  id: string;
  action: string;
  entityType: string;
  entityId?: string;
  description?: string;
  performedBy?: string;
  createdAt: Date;
}
