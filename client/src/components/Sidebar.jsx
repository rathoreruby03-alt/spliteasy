import {
  LayoutDashboard,
  ReceiptText,
  Users,
  Wallet,
  Menu,
  X,
  ArrowLeftRight,
} from "lucide-react";

const items = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Expenses", icon: ReceiptText },
  { label: "Members", icon: Users },
  { label: "Settle Up", icon: ArrowLeftRight },
];

export default function Sidebar({ active, onChange, open, onClose }) {
  return (
    <>
      {open && <button className="mobile-scrim" aria-label="Close menu" onClick={onClose} />}
      <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark"><Wallet size={21} strokeWidth={2.4} /></div>
          <span>Split<span className="brand-light">Easy</span></span>
          <button className="icon-button sidebar-close" onClick={onClose} aria-label="Close menu"><X size={19} /></button>
        </div>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav">
          {items.map(({ label, icon: Icon }) => (
            <button key={label} className={`nav-item ${active === label ? "nav-active" : ""}`} onClick={() => { onChange(label); onClose(); }}>
              <Icon size={18} /><span>{label}</span>
              {label === "Expenses" && <span className="nav-dot" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon">✦</div>
            <strong>Sharing made simple</strong>
            <p>Keep every group expense clear, fair and organized.</p>
          </div>
          <div className="profile">
            <div className="avatar avatar-purple">SE</div>
            <div><strong>SplitEasy</strong><small>Personal workspace</small></div>
          </div>
        </div>
      </aside>
    </>
  );
}