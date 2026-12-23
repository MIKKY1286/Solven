import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Award,
  Bell,
  BellOff,
  BellRing,
  CheckCheck,
  CreditCard,
  FileText,
  GraduationCap,
  Loader2,
  Megaphone,
  RefreshCw,
  Send,
  Smartphone,
  Video,
  X,
} from 'lucide-react';
import api from '../../services/api';
import { formatDateTime, extractApiError } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';
import {
  disableDevicePush,
  enableDevicePush,
  getCurrentPushSubscription,
  isIosNeedsHomeScreen,
  isPushSupported,
  sendTestPushNotification,
} from '../../services/pushNotifications';

const TYPE_STYLE = {
  payment: { icon: CreditCard, bg: 'bg-emerald-50 text-emerald-600' },
  registration: { icon: GraduationCap, bg: 'bg-[#ECEFFF] text-[#2B44CC]' },
  admission: { icon: GraduationCap, bg: 'bg-emerald-50 text-emerald-600' },
  class: { icon: Video, bg: 'bg-[#FFF1EB] text-[#F05A1F]' },
  assignment: { icon: FileText, bg: 'bg-amber-50 text-amber-600' },
  grade: { icon: Award, bg: 'bg-[#ECEFFF] text-[#2B44CC]' },
  announcement: { icon: Megaphone, bg: 'bg-[#FFF1EB] text-[#F05A1F]' },
  certificate: { icon: Award, bg: 'bg-emerald-50 text-emerald-600' },
  system: { icon: Bell, bg: 'bg-[#ECEFFF] text-[#2B44CC]' },
};

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [pushSubscribed, setPushSubscribed] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [testingPush, setTestingPush] = useState(false);
  const [permissionState, setPermissionState] = useState(
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  );
  const ref = useRef(null);
  const navigate = useNavigate();
  const toast = useToast();

  const pushSupported = isPushSupported();
  const iosNeedsInstall = isIosNeedsHomeScreen();

  const syncPushStatus = useCallback(async () => {
    if (!pushSupported) return;
    setPermissionState(Notification.permission);
    const sub = await getCurrentPushSubscription();
    setPushSubscribed(Boolean(sub && Notification.permission === 'granted'));
  }, [pushSupported]);

  const loadNotifications = useCallback(async ({ showSpinner = false } = {}) => {
    try {
      if (showSpinner) setLoading(true);
      const res = await api.get('/notifications');
      setItems(res.data.data || []);
      setUnread(res.data.meta?.unreadCount || 0);
      setHasError(false);
    } catch {
      setHasError(true);
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, []);

  // Load on mount, refresh every 30s when visible, and refresh on window focus
  useEffect(() => {
    loadNotifications();
    syncPushStatus();

    const intervalId = setInterval(() => {
      if (!document.hidden) {
        loadNotifications();
      }
    }, 30000);

    const handleFocus = () => {
      loadNotifications();
      syncPushStatus();
    };
    const handleVisibility = () => {
      if (!document.hidden) {
        loadNotifications();
        syncPushStatus();
      }
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [loadNotifications, syncPushStatus]);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const toggleOpen = () => {
    const next = !open;
    setOpen(next);
    if (next) {
      loadNotifications({ showSpinner: items.length === 0 });
      syncPushStatus();
    }
  };

  const handleTogglePush = async () => {
    try {
      setPushBusy(true);
      if (pushSubscribed) {
        await disableDevicePush();
        setPushSubscribed(false);
        toast.info('Lock-screen push notifications disabled for this device.');
      } else {
        await enableDevicePush();
        setPushSubscribed(true);
        setPermissionState('granted');
        toast.success('Lock-screen push notifications enabled! You can close the tab and still get alerts.');
      }
    } catch (err) {
      setPermissionState(
        typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
      );
      toast.error(extractApiError(err, err?.message || 'Unable to update push notification settings.'));
    } finally {
      setPushBusy(false);
    }
  };

  const handleTestPush = async () => {
    try {
      setTestingPush(true);
      await sendTestPushNotification();
      toast.success('Test lock-screen alert dispatched!');
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to send test push notification.'));
    } finally {
      setTestingPush(false);
    }
  };

  const markRead = async (n) => {
    if (!n.read) {
      setItems((prev) => prev.map((x) => (x._id === n._id ? { ...x, read: true } : x)));
      setUnread((c) => Math.max(0, c - 1));
      api.patch(`/notifications/${n._id}/read`).catch(() => {});
    }
    setOpen(false);
    if (n.link) navigate(n.link);
  };

  const markAllRead = async () => {
    setItems((prev) => prev.map((x) => ({ ...x, read: true })));
    setUnread(0);
    await api.patch('/notifications/read-all').catch(() => {});
  };

  const dismissOne = async (e, n) => {
    e.stopPropagation();
    setItems((prev) => prev.filter((x) => x._id !== n._id));
    if (!n.read) setUnread((c) => Math.max(0, c - 1));
    await api.delete(`/notifications/${n._id}`).catch(() => {});
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={toggleOpen}
        className={`relative rounded-xl border p-2 transition ${
          open
            ? 'border-[#2B44CC]/40 bg-[#ECEFFF] text-[#2B44CC]'
            : 'border-[#E1E5FA] bg-white text-[#3B4266] hover:bg-[#F6F7FF] hover:text-[#18246A]'
        }`}
        aria-label="Notifications"
        aria-expanded={open}
      >
        {pushSubscribed ? <BellRing className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
        {unread > 0 && (
          <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-[17px] items-center justify-center rounded-full bg-[#F05A1F] px-1 text-[10px] font-bold text-white shadow-sm ring-2 ring-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-[#DCE0FA] bg-white shadow-elevated sm:w-96">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[#E1E5FA] bg-[#F6F7FF]/80 px-4 py-3">
            <div className="flex items-center gap-2">
              <h4 className="font-heading text-sm font-bold text-[#18246A]">Notifications</h4>
              {unread > 0 && (
                <span className="rounded-full bg-[#F05A1F]/10 px-2 py-0.5 text-[10px] font-bold text-[#F05A1F]">
                  {unread} new
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => loadNotifications({ showSpinner: true })}
                className="rounded-lg p-1 text-[#6B7299] transition hover:bg-white hover:text-[#2B44CC]"
                title="Refresh notifications"
                aria-label="Refresh notifications"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
              {unread > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#2B44CC] hover:underline"
                >
                  <CheckCheck className="h-3.5 w-3.5" /> Mark all read
                </button>
              )}
            </div>
          </div>

          {/* Lock-Screen / Background Web Push Bar */}
          {iosNeedsInstall ? (
            <div className="flex items-start gap-2.5 border-b border-[#E1E5FA] bg-[#ECEFFF]/55 px-4 py-2.5 text-[11px] text-[#18246A]">
              <Smartphone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2B44CC]" />
              <p>
                <strong>iPhone/iPad:</strong> Tap <strong>Share → Add to Home Screen</strong> to enable lock-screen alerts.
              </p>
            </div>
          ) : pushSupported ? (
            <div className="flex items-center justify-between gap-2 border-b border-[#E1E5FA] bg-white px-4 py-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <div
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${
                    pushSubscribed
                      ? 'bg-emerald-50 text-emerald-600'
                      : permissionState === 'denied'
                      ? 'bg-red-50 text-red-500'
                      : 'bg-[#ECEFFF] text-[#2B44CC]'
                  }`}
                >
                  {pushSubscribed ? (
                    <BellRing className="h-3.5 w-3.5" />
                  ) : permissionState === 'denied' ? (
                    <BellOff className="h-3.5 w-3.5" />
                  ) : (
                    <Smartphone className="h-3.5 w-3.5" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-bold text-[#18246A]">
                    {pushSubscribed
                      ? 'Lock-Screen Alerts: On'
                      : permissionState === 'denied'
                      ? 'Alerts Blocked in Browser'
                      : 'Lock-Screen Push Alerts'}
                  </p>
                  <p className="truncate text-[10px] text-[#6B7299]">
                    {pushSubscribed
                      ? 'Delivered even when SOLVENN is closed'
                      : permissionState === 'denied'
                      ? 'Allow notifications in browser site settings'
                      : 'Get notified when the site is closed'}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {pushSubscribed && (
                  <button
                    type="button"
                    disabled={testingPush}
                    onClick={handleTestPush}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#DCE0FA] bg-[#F6F7FF] px-2 py-1 text-[10px] font-semibold text-[#2B44CC] transition hover:bg-[#ECEFFF] disabled:opacity-60"
                    title="Send a test notification to this device"
                  >
                    {testingPush ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Send className="h-3 w-3" />
                    )}
                    Test
                  </button>
                )}
                {permissionState !== 'denied' && (
                  <button
                    type="button"
                    disabled={pushBusy}
                    onClick={handleTogglePush}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[10px] font-bold transition disabled:opacity-60 ${
                      pushSubscribed
                        ? 'border border-[#DCE0FA] bg-white text-[#6B7299] hover:border-red-200 hover:bg-red-50 hover:text-red-600'
                        : 'bg-[#F05A1F] text-white hover:bg-[#DA4B13]'
                    }`}
                  >
                    {pushBusy && <Loader2 className="h-3 w-3 animate-spin" />}
                    {pushSubscribed ? 'Turn Off' : 'Enable'}
                  </button>
                )}
              </div>
            </div>
          ) : null}

          {/* Notification List */}
          <div className="max-h-96 divide-y divide-[#E1E5FA] overflow-y-auto">
            {loading && items.length === 0 ? (
              <div className="flex items-center justify-center gap-2 px-4 py-10 text-xs text-[#6B7299]">
                <Loader2 className="h-4 w-4 animate-spin text-[#2B44CC]" /> Loading notifications...
              </div>
            ) : hasError && items.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <p className="text-xs font-medium text-[#18246A]">Could not load notifications</p>
                <button
                  type="button"
                  onClick={() => loadNotifications({ showSpinner: true })}
                  className="mt-2 text-xs font-semibold text-[#2B44CC] hover:underline"
                >
                  Try again
                </button>
              </div>
            ) : items.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <div className="mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-[#ECEFFF] text-[#2B44CC]">
                  <Bell className="h-4 w-4" />
                </div>
                <p className="text-xs font-semibold text-[#18246A]">You&apos;re all caught up</p>
                <p className="mt-1 text-[11px] text-[#6B7299]">
                  New admissions, payments, classes, assignments, and announcements will appear here.
                </p>
              </div>
            ) : (
              items.map((n) => {
                const style = TYPE_STYLE[n.type] || TYPE_STYLE.system;
                const Icon = style.icon;
                return (
                  <div
                    key={n._id}
                    role="button"
                    tabIndex={0}
                    onClick={() => markRead(n)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        markRead(n);
                      }
                    }}
                    className={`group flex cursor-pointer items-start gap-3 px-4 py-3.5 text-left transition hover:bg-[#F6F7FF] ${
                      n.read ? 'bg-white' : 'bg-[#ECEFFF]/40'
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${style.bg}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-bold text-[#18246A]">{n.title}</p>
                        <div className="flex shrink-0 items-center gap-1.5">
                          {!n.read && <span className="h-2 w-2 rounded-full bg-[#F05A1F]" />}
                          <button
                            type="button"
                            onClick={(e) => dismissOne(e, n)}
                            className="rounded p-0.5 text-slate-400 opacity-70 transition hover:bg-slate-200/70 hover:text-slate-700 sm:opacity-0 sm:group-hover:opacity-100"
                            title="Dismiss"
                            aria-label="Dismiss notification"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#6B7299]">{n.message}</p>
                      <p className="mt-1.5 text-[10px] font-medium text-[#9AA0C2]">
                        {formatDateTime(n.createdAt)}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
