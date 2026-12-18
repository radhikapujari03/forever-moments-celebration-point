import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import {
  fetchMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/notificationService';
import { formatDateTime } from '../utils/format';

export function NotificationBell() {
  const navigate = useNavigate();
  const containerRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await fetchMyNotifications({ limit: 8 });
      setItems(res.data.items || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch {
      // Ignore silent background polling errors.
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => {
      loadNotifications();
    });
    const timer = window.setInterval(loadNotifications, 45000);
    const onFocus = () => loadNotifications();
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [loadNotifications]);

  useEffect(() => {
    if (!open) return undefined;
    const onClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    window.addEventListener('mousedown', onClickOutside);
    return () => window.removeEventListener('mousedown', onClickOutside);
  }, [open]);

  const handleToggle = () => {
    const next = !open;
    setOpen(next);
    if (next) {
      setLoading(true);
      loadNotifications().finally(() => setLoading(false));
    }
  };

  const handleItemClick = async (notification) => {
    setOpen(false);
    if (!notification.isRead) {
      setItems((prev) =>
        prev.map((item) =>
          item._id === notification._id ? { ...item, isRead: true } : item
        )
      );
      setUnreadCount((c) => Math.max(0, c - 1));
      markNotificationRead(notification._id).catch(() => {});
    }
    if (notification.bookingId) {
      navigate(`/account/bookings/${encodeURIComponent(notification.bookingId)}`);
    } else {
      navigate('/account/notifications');
    }
  };

  const handleMarkAll = async () => {
    try {
      await markAllNotificationsRead();
      setItems((prev) => prev.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
    } catch {
      // Ignore errors.
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        aria-label="Notifications"
        className="relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-charcoal-border bg-charcoal/80 text-muted-text transition-colors hover:border-champagne/60 hover:text-champagne"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-champagne px-1 text-[10px] font-bold text-deep-black">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 max-w-[90vw] overflow-hidden rounded-2xl border border-champagne/30 bg-charcoal shadow-2xl shadow-black/60">
          <div className="flex items-center justify-between border-b border-charcoal-border px-4 py-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-white">
              Notifications
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAll}
                className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-champagne hover:underline"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-charcoal-border/60">
            {loading && items.length === 0 ? (
              <div className="p-6 text-center text-xs text-muted-text">Loading…</div>
            ) : items.length === 0 ? (
              <div className="p-6 text-center text-xs text-muted-text">
                No notifications yet.
              </div>
            ) : (
              items.map((item) => (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => handleItemClick(item)}
                  className={`block w-full cursor-pointer px-4 py-3 text-left transition-colors hover:bg-deep-black/50 ${
                    item.isRead ? 'opacity-75' : 'bg-champagne/5'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white">
                      {item.title}
                    </span>
                    {!item.isRead && (
                      <span className="h-2 w-2 shrink-0 rounded-full bg-champagne" />
                    )}
                  </div>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-muted-text">
                    {item.message}
                  </p>
                  <p className="mt-1 text-[10px] text-muted-text/75">
                    {formatDateTime(item.createdAt)}
                  </p>
                </button>
              ))
            )}
          </div>

          <Link
            to="/account/notifications"
            onClick={() => setOpen(false)}
            className="block border-t border-charcoal-border bg-deep-black/40 px-4 py-2.5 text-center text-xs font-medium text-champagne hover:bg-deep-black/70"
          >
            View all notifications
          </Link>
        </div>
      )}
    </div>
  );
}

export default NotificationBell;
