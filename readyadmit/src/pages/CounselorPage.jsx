import { useEffect, useMemo, useState } from "react";
import AppLayout from "../components/AppLayout";
import { authHeader, api } from "../lib/api";
import {
  PaperAirplaneIcon,
  CalendarDaysIcon,
  ClockIcon,
  UserGroupIcon,
  CheckCircleIcon,
} from "@heroicons/react/24/outline";

/** Simple date helpers **/
function toISODate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

const COLLEGES = [
  "West Point",
  "Duke",
  "Carnegie Mellon",
  "UT - Austin",
  "Vanderbilt",
  "UNC Chapel Hill",
  "University of Virginia",
  "Washington and Lee",
  "William and Mary",
  "IU Bloomington",
  "Villanova",
  "University of Maryland",
  "Fordham",
  "UMass Amherst",
];

export default function CounselorPage() {
  const [history, setHistory] = useState([]);
  const [msg, setMsg] = useState("");
  const [sending, setSending] = useState(false);

  // Booking state
  const [bookings, setBookings] = useState([]);
  const [college, setCollege] = useState(COLLEGES[0]);
  const [date, setDate] = useState(toISODate(new Date(Date.now() + 86400000))); // default tomorrow
  const [slot, setSlot] = useState(""); // "HH:MM"
  const [bookingBusy, setBookingBusy] = useState(false);

  // Demo slot generator (you can replace with /api/availability?college=X&date=Y)
  const slots = useMemo(() => {
    // Offer afternoon/evening on weekdays
    const base = ["15:00", "16:00", "17:00", "19:00", "20:00"];
    const day = new Date(date).getDay(); // 0 Sun ... 6 Sat
    return day === 0 ? [] : base;
  }, [date]);

  useEffect(() => {
    if (!localStorage.getItem("token")) window.location.href = "/signin";
  }, []);

  async function load() {
    const h = await fetch("/api/counselor/history", { headers: { ...authHeader() } }).then(r => r.json());
    setHistory(h || []);
    const b = await fetch("/api/bookings", { headers: { ...authHeader() } }).then(r => r.json());
    setBookings(Array.isArray(b) ? b : []);
  }

  useEffect(() => { load(); }, []);

  async function send() {
    if (!msg.trim()) return;
    setSending(true);
    try {
      await fetch("/api/counselor/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeader() },
        body: JSON.stringify({ message: msg })
      });
      setMsg("");
      await load();
    } finally {
      setSending(false);
    }
  }

  async function book() {
    if (!college || !date || !slot) return;
    setBookingBusy(true);
    try {
      const payload = { college, date, time: slot, durationMinutes: 60 };
      await api("/bookings", { method: "POST", body: JSON.stringify(payload) });
      setSlot("");
      await load();
    } finally {
      setBookingBusy(false);
    }
  }

  return (
    <AppLayout active="counselor">
      <div className="flex items-baseline justify-between">
        <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-blue-400 bg-clip-text text-transparent">
          Counselor
        </h1>
        <a href="/essays" className="px-3 py-2 rounded-lg border border-gray-200 hover:bg-gray-50 text-sm">
          Improve Essays
        </a>
      </div>

      <div className="grid lg:grid-cols-3 gap-6 mt-6">
        {/* AI Counselor chat */}
        <div className="lg:col-span-2 p-5 rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="flex items-center gap-2 text-sm text-gray-700 mb-3">
            <UserGroupIcon className="w-5 h-5" /> AI Counselor
          </div>

          <div className="space-y-3 max-h-[55vh] overflow-auto pr-1">
            {history.map((h) => (
              <div
                key={h.id}
                className={`p-3 rounded-lg border ${
                  h.role === "user" ? "bg-white border-gray-200" : "bg-gray-50 border-gray-200"
                }`}
              >
                <div className="text-[11px] text-gray-500 mb-1">{h.role}</div>
                <div className="text-gray-800 whitespace-pre-wrap">{h.message}</div>
              </div>
            ))}
            {history.length === 0 && (
              <div className="text-sm text-gray-500">
                Ask anything about strategy, timelines, scholarships, or essay topics. Try: <em>
                “I’m applying CS to CMU; what should my ECs emphasize?”</em>
              </div>
            )}
          </div>

          <div className="mt-4 flex gap-2">
            <textarea
              className="flex-1 border rounded-lg px-3 py-2 h-24"
              placeholder="Ask the AI counselor…"
              value={msg}
              onChange={(e) => setMsg(e.target.value)}
            />
            <button
              onClick={send}
              disabled={sending || !msg.trim()}
              className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-700 self-end flex items-center gap-1"
            >
              <PaperAirplaneIcon className="w-4 h-4" />
              {sending ? "Sending…" : "Send"}
            </button>
          </div>
        </div>

        {/* Human 1-on-1 Booking */}
        <div className="p-5 rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-white shadow-sm">
          <div className="flex items-center gap-2 text-sm text-gray-700">
            <CalendarDaysIcon className="w-5 h-5 text-blue-600" />
            Book a 1-on-1 with an admitted counselor
          </div>

          <div className="mt-3 space-y-3">
            <div>
              <label className="text-xs text-gray-600">Target college</label>
              <select
                className="w-full border rounded-lg px-3 py-2 mt-1"
                value={college}
                onChange={(e) => setCollege(e.target.value)}
              >
                {COLLEGES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            <div>
              <label className="text-xs text-gray-600">Date</label>
              <input
                type="date"
                className="w-full border rounded-lg px-3 py-2 mt-1"
                value={date}
                min={toISODate(new Date())}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>

            <div>
              <label className="text-xs text-gray-600">Time slot</label>
              <div className="mt-1 grid grid-cols-3 gap-2">
                {slots.length === 0 && (
                  <div className="col-span-3 text-xs text-gray-500">
                    No slots for selected date. Try another day.
                  </div>
                )}
                {slots.map(s => (
                  <button
                    key={s}
                    onClick={() => setSlot(s)}
                    className={`px-3 py-2 rounded-lg border text-sm ${
                      slot === s ? "border-blue-500 bg-blue-50 text-blue-700" : "border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    <ClockIcon className="w-4 h-4 inline mr-1" />
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={book}
              disabled={bookingBusy || !slot}
              className="w-full px-4 py-2 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-700"
            >
              {bookingBusy ? "Booking…" : "Book Session"}
            </button>

            <div className="pt-3 border-t">
              <div className="text-sm font-medium text-gray-800 mb-2">Upcoming sessions</div>
              {bookings.length === 0 ? (
                <div className="text-sm text-gray-500">No sessions booked yet.</div>
              ) : (
                <ul className="space-y-2">
                  {bookings.map((b) => (
                    <li key={b.id} className="p-2 rounded-lg border border-gray-200 bg-white flex items-center justify-between">
                      <div>
                        <div className="text-sm text-gray-900">{b.college}</div>
                        <div className="text-xs text-gray-500">{b.date} · {b.time} ({b.durationMinutes || 60} min)</div>
                      </div>
                      <CheckCircleIcon className="w-5 h-5 text-green-500" />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
