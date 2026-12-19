import React from 'react';
import { Bell, CheckCheck, X } from 'lucide-react';
import type { TranslationSet } from '../data/i18n';
import type { PushNotification } from '../types/logistics';

interface NotificationsDrawerProps {
  t: TranslationSet;
  open: boolean;
  onClose: () => void;
  notifications: PushNotification[];
  pushPermission: NotificationPermission | 'unsupported';
  onEnablePush: () => void;
  onMarkAllRead: () => void;
  onSelectTrackingCode: (code: string) => void;
}

export const NotificationsDrawer: React.FC<NotificationsDrawerProps> = ({
  t,
  open,
  onClose,
  notifications,
  pushPermission,
  onEnablePush,
  onMarkAllRead,
  onSelectTrackingCode,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#05122E]/60 backdrop-blur-xs">
      <div className="w-full max-w-md h-full bg-white dark:bg-[#09204E] border-s border-amber-400/30 dark:border-amber-400/35 flex flex-col">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-amber-400/25 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Bell className="h-4 w-4 text-amber-500" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {t.notificationsTitle}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            aria-label="Close notifications"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-5 py-3 border-b border-slate-200 dark:border-amber-400/25 flex items-center justify-between gap-3 bg-amber-50/70 dark:bg-[#07183D]">
          {pushPermission !== 'granted' && pushPermission !== 'unsupported' ? (
            <button
              type="button"
              onClick={onEnablePush}
              className="text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
            >
              {t.enablePush}
            </button>
          ) : (
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {pushPermission === 'granted' ? 'Browser Push Alerts Active' : 'In-App Live Feed'}
            </span>
          )}

          <button
            type="button"
            onClick={onMarkAllRead}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-amber-500 cursor-pointer"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            <span>{t.markAllRead}</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800/80">
          {notifications.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No notifications recorded yet.
            </div>
          ) : (
            notifications.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => {
                  onSelectTrackingCode(n.trackingCode);
                  onClose();
                }}
                className={`w-full text-left p-4 transition-colors hover:bg-slate-50 dark:hover:bg-[#0A162D] cursor-pointer ${
                  n.read ? 'opacity-75' : 'bg-amber-500/5'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs font-mono text-slate-500 dark:text-slate-400 mb-1">
                  <span className="text-amber-600 dark:text-amber-400 font-semibold">
                    {n.trackingCode}
                  </span>
                  <span>{new Date(n.createdAtIso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  {n.title}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                  {n.message}
                </p>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
