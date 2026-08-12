import { Notification } from './notification.schema';

/**
 * TD-1 / FR-M7 — notification dispatch abstraction.
 * v1 ships only the in-app channel (records are read via GET /notifications/me).
 * SMS and e-mail channels plug in here in future releases without touching
 * matching or request logic (see Technical Debt Plan and Future Evolution).
 */
export interface NotificationChannel {
  readonly name: string;
  /** Deliver a batch of created notifications. Must not throw on partial failure. */
  deliver(notifications: Notification[]): Promise<void>;
}

export class InAppChannel implements NotificationChannel {
  readonly name = 'in-app';
  /** In-app delivery is persistence itself: creating the Notification documents IS the delivery. */
  async deliver(): Promise<void> {
    return;
  }
}
