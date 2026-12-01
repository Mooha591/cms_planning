import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { usePlanning } from "../context/PlanningContext";
import { useSyncedLocalStorage } from "../lib/useLocalStorage";

const defaults = JSON.stringify({ enabled: false, before: 60, evening: false, time: "20:00" });
function useSettings() {
  const { user } = useAuth();
  const [raw, setRaw] = useSyncedLocalStorage(`kyzenday:reminders:${user.id}`, defaults);
  let settings;
  try { settings = { ...JSON.parse(defaults), ...JSON.parse(raw) }; } catch { settings = JSON.parse(defaults); }
  return [settings, (next) => setRaw(JSON.stringify(next))];
}

export function ReminderSettings() {
  const [settings, setSettings] = useSettings();
  const [message, setMessage] = useState("");
  const supported = typeof Notification !== "undefined" && "serviceWorker" in navigator;
  async function toggle() {
    if (settings.enabled) { setSettings({ ...settings, enabled: false }); return; }
    if (!supported) { setMessage("Les notifications ne sont pas disponibles sur cet appareil."); return; }
    const permission = await Notification.requestPermission();
    if (permission !== "granted") { setMessage("Autorise les notifications dans les réglages du navigateur."); return; }
    setMessage("");
    setSettings({ ...settings, enabled: true });
  }
  return <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
    <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Rappels</h2>
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={settings.enabled} onChange={toggle} /> Activer les notifications</label>
    <label className="mt-3 block text-sm">Avant une mission
      <select className="input mt-1" value={settings.before} disabled={!settings.enabled} onChange={(e) => setSettings({ ...settings, before: Number(e.target.value) })}>
        <option value="0">Désactivé</option><option value="15">15 minutes avant</option><option value="30">30 minutes avant</option><option value="60">1 heure avant</option><option value="120">2 heures avant</option><option value="1440">1 jour avant</option>
      </select>
    </label>
    <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={settings.evening} disabled={!settings.enabled} onChange={(e) => setSettings({ ...settings, evening: e.target.checked })} /> Rappel quotidien pour saisir mes heures</label>
    {settings.evening && <label className="mt-2 block text-sm">Heure du rappel<input className="input mt-1" type="time" value={settings.time} disabled={!settings.enabled} onChange={(e) => setSettings({ ...settings, time: e.target.value })} /></label>}
    <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">Sur cet appareil, les rappels nécessitent que l'application reste ouverte et connectée. Ils peuvent être retardés si le navigateur met l'onglet en veille.</p>
    {message && <p role="status" className="mt-2 text-sm text-rose-600">{message}</p>}
  </section>;
}

export function ReminderScheduler() {
  const [settings] = useSettings();
  const { shifts } = usePlanning();
  const { user } = useAuth();
  useEffect(() => {
    if (!settings.enabled || typeof Notification === "undefined" || Notification.permission !== "granted") return;
    let active = true;
    async function check() {
      const now = new Date();
      const due = [];
      if (settings.before) for (const shift of shifts) {
        if (!shift.date || !shift.debut) continue;
        const start = new Date(`${shift.date}T${shift.debut}`);
        const delay = now - (start.getTime() - settings.before * 60000);
        if (delay >= 0 && delay < 60000 && now < start) due.push({ key: `shift:${shift.id}:${start.getTime()}:${settings.before}`, title: "Mission à venir", body: `Ta mission commence à ${shift.debut}.`, url: "/planning" });
      }
      const day = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")}`;
      const evening = new Date(`${day}T${settings.time}`);
      if (settings.evening && now - evening >= 0 && now - evening < 60000) due.push({ key: `evening:${day}`, title: "N'oublie pas tes heures", body: "Pense à saisir ta journée dans KyzenDay.", url: "/nouveau" });
      for (const item of due) {
        const key = `kyzenday:reminder-sent:${user.id}:${item.key}`;
        try {
          if (localStorage.getItem(key)) continue;
          localStorage.setItem(key, "1");
          const registration = await navigator.serviceWorker.ready;
          if (!active) return;
          await registration.showNotification(item.title, { body: item.body, icon: "/icon-192.png", tag: key, data: { url: item.url } });
        } catch { try { localStorage.removeItem(key); } catch { /* stockage indisponible */ } }
      }
    }
    check();
    const timer = setInterval(check, 15000);
    return () => { active = false; clearInterval(timer); };
  }, [settings.enabled, settings.before, settings.evening, settings.time, shifts, user.id]);
  return null;
}
