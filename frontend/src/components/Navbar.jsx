import { useState } from 'react';
import {
  Wallet,
  LayoutDashboard,
  ReceiptText,
  Scale,
  ArrowRightLeft,
  Settings,
  Plus,
  Menu,
  X,
} from 'lucide-react';
import { NAV_ITEMS } from '../utils/constants';

const NAV_ICONS = {
  dashboard: LayoutDashboard,
  expenses: ReceiptText,
  balances: Scale,
  settlement: ArrowRightLeft,
  settings: Settings,
};

function Navbar({ activeTab, onSelectTab, onAddExpenseClick }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleTabClick = (tabId) => {
    onSelectTab(tabId);
    setMobileMenuOpen(false);
  };

  const handleAddClick = () => {
    onAddExpenseClick();
    setMobileMenuOpen(false);
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        {/* Brand Logo */}
        <button
          type="button"
          className="brand"
          onClick={() => handleTabClick('dashboard')}
          aria-label="Go to SplitEasy Dashboard"
        >
          <span className="brand-icon">
            <Wallet size={21} strokeWidth={2.2} />
          </span>
          <span className="brand-text">
            <span className="brand-name">SplitEasy</span>
            <span className="brand-tagline">Shared Flat &amp; Group Expenses</span>
          </span>
        </button>

        {/* Desktop Navigation Links */}
        <nav className="nav-links" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = NAV_ICONS[item.id];
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-link ${isActive ? 'active' : ''}`}
                onClick={() => handleTabClick(item.id)}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Primary Action & Mobile Toggle */}
        <div className="nav-actions">
          <button
            type="button"
            className="btn btn-primary btn-add-desktop"
            onClick={handleAddClick}
          >
            <Plus size={18} />
            <span>Add Expense</span>
          </button>

          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <nav
        className={`mobile-nav-drawer ${mobileMenuOpen ? 'open' : ''}`}
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = NAV_ICONS[item.id];
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`nav-link ${isActive ? 'active' : ''}`}
              onClick={() => handleTabClick(item.id)}
            >
              <Icon size={17} />
              <span>{item.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          className="btn btn-primary"
          style={{ marginTop: '6px', width: '100%' }}
          onClick={handleAddClick}
        >
          <Plus size={18} />
          <span>Add Expense</span>
        </button>
      </nav>
    </header>
  );
}

export default Navbar;
