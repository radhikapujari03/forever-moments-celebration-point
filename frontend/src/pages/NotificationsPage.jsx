import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bell, CheckCheck, MailCheck, RefreshCw } from 'lucide-react';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { usePageMeta } from '../hooks/usePageMeta';
import {
  fetchMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/notificationService';
import { formatDateTime } from '../utils/format';

export function NotificationsPage() {
  usePageMeta({
    title: 'Notifications | Forever Moments Celebration Point',
    description: 'View in-app booking status notifications and updates.',
  });

  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const res = await fetchMyNotifications({
        limit: 50,
        ...(unreadOnly ? { unreadOnly: true } : {}),
      });
      setItems(res.data.items || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch (err) {
      setError(err.message || 'Unable to load notifications.');
    } finally {
      setLoading(false);
    }
  }, [unreadOnly]);

  useEffect(() => {
    Promise.resolve().then(() => {
      load();
    });
  }, [load]);

  const handleMarkRead = async (id) => {
    try {
      await markNotificationRead(id);
      setItems((prev) =>
        prev.map((item) => (item._id === id ? { ...item, isRead: true } : item))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // Ignore error.
    }
  };

  const handleMarkAll = async () => {
    try {
      await markAllNotificationsRead();
      setItems((prev) => prev.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
    } catch {
      // Ignore error.
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-4 rounded-3xl border border-charcoal-border bg-charcoal/80 p-5 sm:flex-row sm:items-end sm:justify-between sm:p-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.2em] text-champagne">
            <Bell className="h-3.5 w-3.5" />
            Updates
          </span>
          <h1 className="mt-1.5 font-display text-3xl font-semibold text-white">
            Notifications
          </h1>
          <p className="mt-1 text-sm text-muted-text">
            Real-time status updates for your submitted, confirmed, completed, or cancelled bookings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setUnreadOnly((v) => !v)}
            className={`min-h-[38px] cursor-pointer rounded-full border px-3.5 text-xs font-medium transition-colors ${
              unreadOnly
                ? 'border-champagne bg-champagne text-deep-black'
                : 'border-charcoal-border text-muted-text hover:text-white'
            }`}
          >
            {unreadOnly ? 'Showing Unread' : `Unread (${unreadCount})`}
          </button>
          {unreadCount > 0 && (
            <Button onClick={handleMarkAll} variant="secondary" size="sm">
              <CheckCheck className="h-4 w-4" />
              Mark all read
            </Button>
          )}
          <Button onClick={load} variant="ghost" size="sm">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </section>

      {error && <Alert variant="error">{error}</Alert>}

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-charcoal/60" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-charcoal-border bg-charcoal/50 p-12 text-center text-sm text-muted-text">
          {unreadOnly ? 'You have no unread notifications.' : 'No notifications yet.'}
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => (
            <li
              key={item._id}
              className={`rounded-2xl border p-4 transition-colors sm:p-5 ${
                item.isRead
                  ? 'border-charcoal-border bg-charcoal/60'
                  : 'border-champagne/45 bg-champagne/10'
              }`}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {!item.isRead && (
                      <span className="h-2 w-2 rounded-full bg-champagne" />
                    )}
                    <h2 className="font-display text-lg font-semibold text-white">
                      {item.title}
                    </h2>
                    {item.bookingId && (
                      <span className="font-mono text-xs text-champagne-light">
                        {item.bookingId}
                      </span>
                    )}
                    {item.emailStatus === 'sent' && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-400/10 px-2 py-0.5 text-[10px] text-emerald-300">
                        <MailCheck className="h-3 w-3" />
                        Email confirmed
                      </span>
                    )}
                  </div>
                  <p className="text-sm leading-relaxed text-white/90">
                    {item.message}
                  </p>
                  <p className="text-[11px] text-muted-text">
                    {formatDateTime(item.createdAt)}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {!item.isRead && (
                    <button
                      type="button"
                      onClick={() => handleMarkRead(item._id)}
                      className="cursor-pointer rounded-full border border-charcoal-border px-3 py-1.5 text-xs text-muted-text hover:text-white"
                    >
                      Mark read
                    </button>
                  )}
                  {item.bookingId && (
                    <Link
                      to={`/account/bookings/${encodeURIComponent(item.bookingId)}`}
                      className="inline-flex items-center gap-1 rounded-full border border-champagne/40 px-3.5 py-1.5 text-xs font-medium text-champagne-light hover:bg-champagne hover:text-deep-black"
                    >
                      View booking
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default NotificationsPage;
