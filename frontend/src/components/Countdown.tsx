import { useEffect, useState } from "react";

function diff(target: Date) {
  const ms = Math.max(0, target.getTime() - Date.now());
  const days = Math.floor(ms / 86400000);
  const hours = Math.floor((ms % 86400000) / 3600000);
  const minutes = Math.floor((ms % 3600000) / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  return { days, hours, minutes, seconds };
}

export function Countdown({ date }: { date: string }) {
  const [t, setT] = useState(() => diff(new Date(date)));

  useEffect(() => {
    const target = new Date(date);
    setT(diff(target));
    const id = setInterval(() => setT(diff(target)), 1000);
    return () => clearInterval(id);
  }, [date]);

  const target = new Date(date);
  if (target.getTime() <= Date.now()) return null;

  const blocks = [
    { v: t.days, l: "Days" },
    { v: t.hours, l: "Hours" },
    { v: t.minutes, l: "Min" },
    { v: t.seconds, l: "Sec" },
  ];

  return (
    <div className="flex items-center justify-center gap-3 md:gap-5">
      {blocks.map((b) => (
        <div key={b.l} className="text-center">
          <div className="bg-card border border-border rounded-2xl min-w-[68px] md:min-w-[88px] px-3 py-3 md:py-4 shadow-card">
            <div className="font-semibold tracking-tight text-3xl md:text-5xl tabular-nums leading-none slashed-zero" style={{ fontFamily: '"Inter", sans-serif' }}>
              {String(b.v).padStart(2, "0")}
            </div>
          </div>
          <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground mt-2">{b.l}</div>
        </div>
      ))}
    </div>
  );
}
