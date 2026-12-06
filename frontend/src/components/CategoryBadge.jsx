import {
  Home,
  Zap,
  Droplets,
  ShoppingCart,
  Wifi,
  Wrench,
  Car,
  Film,
  Package,
} from 'lucide-react';

const CATEGORY_MAP = {
  Rent: { icon: Home, bg: '#eff6ff', color: '#2563eb' },
  Electricity: { icon: Zap, bg: '#fefce8', color: '#ca8a04' },
  Water: { icon: Droplets, bg: '#ecfeff', color: '#0891b2' },
  Groceries: { icon: ShoppingCart, bg: '#f0fdf4', color: '#16a34a' },
  Internet: { icon: Wifi, bg: '#eef2ff', color: '#4f46e5' },
  Maintenance: { icon: Wrench, bg: '#fff7ed', color: '#ea580c' },
  Transportation: { icon: Car, bg: '#f5f3ff', color: '#7c3aed' },
  Entertainment: { icon: Film, bg: '#fdf2f8', color: '#db2777' },
  Other: { icon: Package, bg: '#f8fafc', color: '#475569' },
};

export function CategoryIcon({ category, size = 17 }) {
  const config = CATEGORY_MAP[category] || CATEGORY_MAP.Other;
  const IconComponent = config.icon;
  return (
    <span
      className="category-icon-box"
      style={{ backgroundColor: config.bg, color: config.color }}
      aria-hidden="true"
    >
      <IconComponent size={size} />
    </span>
  );
}

export function CategoryBadge({ category }) {
  const config = CATEGORY_MAP[category] || CATEGORY_MAP.Other;
  const IconComponent = config.icon;
  return (
    <span
      className="category-pill"
      style={{ backgroundColor: config.bg, color: config.color }}
    >
      <IconComponent size={13} />
      <span>{category}</span>
    </span>
  );
}
