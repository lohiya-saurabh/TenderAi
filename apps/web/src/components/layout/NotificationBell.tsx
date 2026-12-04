import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  RefreshCw,
  TriangleAlert,
  Clock,
  ShieldCheck,
  Info,
  Check,
} from 'lucide-react';
import {
  listNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  triggerNotificationScan,
  type NotificationItem,
} from '@/api/notifications.js';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu.js';
import { Button } from '@/components/ui/button.js';
import { Badge } from '@/components/common/Badge.js';
import { Spinner } from '@/components/common/Spinner.js';

export const NotificationBell: React.FC = () => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [scanning, setScanning] = useState(false);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await listNotifications({ limit: 20 });
      if (res.ok && res.data) {
        setNotifications(res.data.notifications);
        setUnreadCount(res.data.unreadCount);
      }
    } catch {
      // Fallback gracefully on network hiccup
    }
  }, []);

  useEffect(() => {
    void fetchNotifications();
    const interval = setInterval(() => {
      void fetchNotifications();
    }, 45000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  const handleMarkAsRead = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await markNotificationAsRead(id);
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === id ? { ...n, isRead: true, readAt: new Date().toISOString() } : n,
        ),
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch {
      // ignore
    }
  };

  const handleMarkAllRead = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      setLoading(true);
      await markAllNotificationsAsRead();
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, isRead: true, readAt: new Date().toISOString() })),
      );
      setUnreadCount(0);
    } finally {
      setLoading(false);
    }
  };

  const handleTriggerScan = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      setScanning(true);
      await triggerNotificationScan();
      await fetchNotifications();
    } finally {
      setScanning(false);
    }
  };

  const handleNotificationClick = (notif: NotificationItem) => {
    if (!notif.isRead) {
      void markNotificationAsRead(notif.id);
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === notif.id ? { ...n, isRead: true, readAt: new Date().toISOString() } : n,
        ),
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    }
    setOpen(false);

    // Deep-link to relevant screen if metadata has bidId
    if (notif.metadata?.bidId && typeof notif.metadata.bidId === 'string') {
      navigate(`/bids/${notif.metadata.bidId}`);
    } else if (notif.category === 'EVIDENCE_EXPIRY') {
      navigate('/company-profile');
    }
  };

  const renderCategoryIcon = (category: string) => {
    switch (category) {
      case 'DEADLINE':
        return <Clock className="w-4 h-4 text-warning shrink-0 mt-0.5" />;
      case 'REVIEW_REQUEST':
      case 'HIGH_RISK_FLAG':
        return <TriangleAlert className="w-4 h-4 text-destructive shrink-0 mt-0.5" />;
      case 'EVIDENCE_EXPIRY':
        return <ShieldCheck className="w-4 h-4 text-primary shrink-0 mt-0.5" />;
      default:
        return <Info className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />;
    }
  };

  const formatTimeAgo = (iso: string) => {
    const diffMs = Date.now() - new Date(iso).getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  };

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="relative inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-muted data-[state=open]:text-foreground"
          aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span
              aria-hidden="true"
              className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-none bg-primary px-1 text-2xs font-semibold tabular-nums text-primary-foreground ring-2 ring-background"
            >
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" sideOffset={8} className="w-80 p-0 sm:w-96">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-3 py-2">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-sm text-foreground">Notifications</span>
            {unreadCount > 0 && (
              <Badge variant="primary" size="sm">
                {unreadCount} new
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
              onClick={handleTriggerScan}
              disabled={scanning}
              title="Check for upcoming deadlines"
              aria-label="Check for upcoming deadlines"
            >
              {scanning ? (
                <Spinner size="sm" className="h-3 w-3" />
              ) : (
                <RefreshCw className="h-3 w-3" />
              )}
            </Button>

            {unreadCount > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground flex items-center gap-1"
                onClick={handleMarkAllRead}
                disabled={loading}
                title="Mark all as read"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                <span>Mark all read</span>
              </Button>
            )}
          </div>
        </div>

        {/* List Content */}
        <div className="max-h-96 overflow-y-auto p-1">
          {notifications.length === 0 ? (
            <div className="p-8 text-center text-xs text-muted-foreground">
              <Bell className="mx-auto h-8 w-8 mb-2 opacity-40 text-muted-foreground" />
              <p className="font-medium text-foreground">No notifications yet</p>
              <p className="mt-1">Deadline reminders and review alerts will appear here.</p>
            </div>
          ) : (
            notifications.map((notif) => (
              <DropdownMenuItem
                key={notif.id}
                onSelect={() => handleNotificationClick(notif)}
                className={`items-start gap-3 py-2.5 text-xs ${notif.isRead ? '' : 'bg-primary/5'}`}
              >
                <span className="contents">{renderCategoryIcon(notif.category)}</span>

                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <p
                      className={`m-0 truncate ${!notif.isRead ? 'font-semibold text-foreground' : 'font-medium text-muted-foreground'}`}
                    >
                      {notif.title}
                    </p>
                    <span className="text-2xs text-muted-foreground shrink-0">
                      {formatTimeAgo(notif.createdAt)}
                    </span>
                  </div>

                  <p className="m-0 line-clamp-2 leading-relaxed text-muted-foreground">
                    {notif.message}
                  </p>
                </div>

                {!notif.isRead && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 text-muted-foreground hover:text-foreground shrink-0"
                    onClick={(e) => void handleMarkAsRead(notif.id, e)}
                    title="Mark as read"
                    aria-label="Mark notification as read"
                  >
                    <Check className="h-3 w-3" />
                  </Button>
                )}
              </DropdownMenuItem>
            ))
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
