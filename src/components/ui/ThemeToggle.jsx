import { useState } from "react";
import Icon from "./Icon";

// Dùng localStorage trực tiếp (không qua lib/storage) vì script trong index.html phải đọc đồng bộ trước khi vẽ trang.
export default function ThemeToggle() {
  const [light, setLight] = useState(() => document.documentElement.dataset.theme === 'light');
  const label = light ? 'Chuyển sang giao diện tối' : 'Chuyển sang giao diện sáng';

  function toggle() {
    const theme = light ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]').content = light ? '#161410' : '#f4efe6';
    try { localStorage.setItem('eh2_theme', theme); } catch { /* bị chặn: chỉ đổi cho phiên này */ }
    setLight(!light);
  }

  return (
    <button className="btn btn-icon theme-toggle" onClick={toggle} aria-label={label} title={label}>
      <Icon name={light ? 'moon' : 'sun'} />
    </button>
  );
}
