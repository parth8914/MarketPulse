import { useCallback, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { apiRequest } from "../services/api.js";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");
export default function NotificationCenter() {
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const seenIds = useRef(new Set());
  const refresh = useCallback(async () => {
    try {
      const response = await apiRequest("/api/notifications?limit=30");
      const loadedItems = response.data.items || [];
      seenIds.current = new Set(loadedItems.map((item) => item._id));
      setItems(loadedItems);
      setUnreadCount(response.data.unreadCount || 0);
      setError("");
    } catch (err) { setError(err.message); }
  }, []);
  useEffect(() => {
    refresh();
    const socket = io(API_BASE_URL || window.location.origin, { withCredentials: true, transports: ["websocket", "polling"] });
    socket.on("notification:new", (notification) => {
      if (seenIds.current.has(notification._id)) return;
      seenIds.current.add(notification._id);
      setItems((current) => [notification, ...current].slice(0, 30));
      if (!notification.readAt) setUnreadCount((count) => count + 1);
    });
    socket.on("connect_error", () => setError("Live updates unavailable. Notification history will still sync."));
    socket.on("connect", refresh);
    return () => { socket.disconnect(); };
  }, [refresh]);
  async function markRead(id) {
    try {
      const response = await apiRequest(`/api/notifications/${id}/read`, { method: "PATCH" });
      setItems((current) => current.map((item) => item._id === id ? response.data.notification : item));
      setUnreadCount((count) => Math.max(0, count - 1));
    } catch (err) { setError(err.message); }
  }
  async function markAllRead() {
    try {
      await apiRequest("/api/notifications/read-all", { method: "PATCH" });
      setItems((current) => current.map((item) => ({ ...item, readAt: item.readAt || new Date().toISOString() })));
      setUnreadCount(0);
    } catch (err) { setError(err.message); }
  }
  return <div className="notification-center">
    <button className="notification-toggle" type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
      Notifications {unreadCount > 0 && <span className="notification-count">{unreadCount > 99 ? "99+" : unreadCount}</span>}
    </button>
    {open && <section className="notification-popover" aria-label="Notifications">
      <header><strong>Notifications</strong><button type="button" onClick={markAllRead} disabled={!unreadCount}>Mark all read</button></header>
      {error && <p className="notification-error">{error}</p>}
      {!items.length && <p className="notification-empty">You're all caught up.</p>}
      <ul>{items.map((item) => <li key={item._id} className={item.readAt ? "" : "is-unread"}>
        <div><strong>{item.title}</strong><p>{item.message}</p><small>{new Date(item.createdAt).toLocaleString()}</small></div>
        {!item.readAt && <button type="button" onClick={() => markRead(item._id)}>Mark read</button>}
      </li>)}</ul>
    </section>}
  </div>;
}
