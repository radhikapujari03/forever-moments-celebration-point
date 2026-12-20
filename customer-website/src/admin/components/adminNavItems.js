import {
  BarChart3,
  CalendarDays,
  CalendarHeart,
  CreditCard,
  Image as ImageIcon,
  LayoutDashboard,
  MessageSquareText,
  Package,
  Settings,
  Star,
  Users,
} from 'lucide-react';

export const ADMIN_NAV_ITEMS = [
  { label: 'Dashboard', to: '/admin/dashboard', end: true, icon: LayoutDashboard },
  { label: 'Bookings', to: '/admin/bookings', icon: CalendarHeart },
  { label: 'Calendar', to: '/admin/calendar', icon: CalendarDays },
  { label: 'Customers', to: '/admin/customers', icon: Users },
  { label: 'Packages', to: '/admin/packages', icon: Package },
  { label: 'Gallery', to: '/admin/gallery', icon: ImageIcon },
  { label: 'Enquiries', to: '/admin/enquiries', icon: MessageSquareText },
  { label: 'Payments', to: '/admin/payments', icon: CreditCard },
  { label: 'Reviews', to: '/admin/reviews', icon: Star },
  { label: 'Analytics', to: '/admin/analytics', icon: BarChart3 },
  { label: 'Settings', to: '/admin/settings', icon: Settings },
];
