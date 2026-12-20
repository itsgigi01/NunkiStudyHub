import { useEffect, useState } from "react";
import {
  Bar, BarChart, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

const shortDay = (key) => new Date(`${key}T12:00:00`).toLocaleDateString("es-AR", { day: "2-digit", month: "short" });

const toKey = (d) => {
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const fillDays = (byDay, range, todayKey) => {
  const days = range === "30d" ? 30 : 7;
  const map = new Map((byDay || []).map((d) => [d.date, d.sessions || 0]));
  const end = new Date(`${todayKey}T12:00:00`);
  const out = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(end);
    d.setDate(end.getDate() - i);
    const key = toKey(d);
    out.push({ date: key, name: shortDay(key), sesiones: map.get(key) || 0 });
  }
  return out;
};

const readToken = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

const useChartTheme = () => {
  const read = () => ({
    cursor: readToken("--surface-container"),
    card: readToken("--surface-lowest"),
    border: readToken("--outline-variant"),
    text: readToken("--on-surface"),
    muted: readToken("--on-surface-variant"),
  });
  const [theme, setTheme] = useState(read);
  useEffect(() => {
    const update = () => setTheme(read());
    update();
    const obs = new MutationObserver(update);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "style"] });
    return () => obs.disconnect();
  }, []);
  return theme;
};

export default function SessionCharts({ byDay, range, todayKey }) {
  const theme = useChartTheme();
  const dayData = fillDays(byDay, range, todayKey);

  if (dayData.length === 0) {
    return <div className="empty">Todavía no registraste sesiones de enfoque.</div>;
  }

  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={dayData} margin={{ top: 18, right: 8, bottom: 0, left: -8 }}>
        <XAxis
          dataKey="name"
          interval={range === "30d" ? 4 : 0}
          tickLine={false}
          axisLine={{ stroke: theme.border }}
          tickMargin={6}
          tick={{ fill: theme.muted, fontSize: 11 }}
        />
        <YAxis
          allowDecimals={false}
          domain={[0, (dataMax) => Math.max(1, dataMax)]}
          tickCount={3}
          width={32}
          tickLine={false}
          axisLine={false}
          tick={{ fill: theme.muted, fontSize: 11, fontFamily: "var(--font-mono)" }}
        />
        <Tooltip
          cursor={{ fill: theme.cursor, fillOpacity: 0.5 }}
          contentStyle={{ background: theme.card, border: `1px solid ${theme.border}`, borderRadius: 8, color: theme.text, fontFamily: "var(--font-body)", fontSize: 13 }}
          labelStyle={{ color: theme.text, fontFamily: "var(--font-body)", fontSize: 12, marginBottom: 4 }}
          itemStyle={{ color: theme.text, fontFamily: "var(--font-mono)", fontSize: 12 }}
        />
        <Bar dataKey="sesiones" radius={[4, 4, 0, 0]} maxBarSize={48} minPointSize={4}>
          <LabelList dataKey="sesiones" position="top" style={{ fontSize: 11, fontFamily: "var(--font-mono)", fill: theme.muted }} />
          {dayData.map((entry) => {
            const isToday = entry.date === todayKey;
            const isZero = entry.sesiones === 0;
            let fill = "var(--primary-container)";
            let stroke = "var(--outline-variant)";
            if (isToday) { fill = "var(--accent)"; stroke = "var(--accent)"; }
            else if (isZero) { fill = "var(--surface-container)"; stroke = "transparent"; }
            return <Cell key={entry.date} fill={fill} stroke={stroke} />;
          })}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
