import { useEffect, useState } from "react";
import "./App.css";

const CATEGORIES = {
  Food: "#fb923c",
  Travel: "#22d3ee",
  Shopping: "#f472b6",
  Bills: "#a78bfa",
  Health: "#34d399",
  Other: "#94a3b8",
};

const money = (n) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(n);

// Local date as YYYY-MM-DD
const today = () => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

function useStored(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(key);
      return saved ? JSON.parse(saved) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* keep working in memory */
    }
  }, [key, value]);
  return [value, setValue];
}

export default function App() {
  const [items, setItems] = useStored("spend.items", []);
  const [budget, setBudget] = useStored("spend.budget", 20000);
  const [month, setMonth] = useState(today().slice(0, 7));
  const [form, setForm] = useState({ title: "", amount: "", category: "Food", date: today() });

  const monthItems = items
    .filter((i) => i.date.startsWith(month))
    .sort((a, b) => b.date.localeCompare(a.date));

  const total = monthItems.reduce((sum, i) => sum + i.amount, 0);
  const left = budget - total;
  const used = budget > 0 ? Math.min((total / budget) * 100, 100) : 0;

  const byCategory = Object.keys(CATEGORIES)
    .map((name) => ({
      name,
      sum: monthItems.filter((i) => i.category === name).reduce((s, i) => s + i.amount, 0),
    }))
    .filter((c) => c.sum > 0)
    .sort((a, b) => b.sum - a.sum);

  const change = (field) => (e) => setForm({ ...form, [field]: e.target.value });
  const valid = form.title.trim() && Number(form.amount) > 0 && form.date;

  const add = (e) => {
    e.preventDefault();
    if (!valid) return;
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setItems([...items, { ...form, id, title: form.title.trim(), amount: Number(form.amount) }]);
    setMonth(form.date.slice(0, 7));
    setForm({ ...form, title: "", amount: "" });
  };

  const exportCsv = () => {
    const quote = (v) => `"${String(v).replace(/"/g, '""')}"`;
    // Stop spreadsheet apps from reading a title as a formula
    const safe = (v) => (/^[=+\-@]/.test(v) ? `'${v}` : v);
    const rows = [
      ["Date", "Title", "Category", "Amount"],
      ...monthItems.map((i) => [i.date, safe(i.title), i.category, i.amount]),
    ];
    const csv = "\ufeff" + rows.map((r) => r.map(quote).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `expenses-${month}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="sp">
      <main className="sp-shell">
        <header className="sp-top">
          <h1>Spend<span>Wise</span></h1>
          <input type="month" aria-label="Month" value={month}
            onChange={(e) => e.target.value && setMonth(e.target.value)} />
        </header>

        <section className="sp-hero">
          <p>Spent this month</p>
          <strong>{money(total)}</strong>
          <div className="sp-bar">
            <div className={left < 0 ? "over" : ""} style={{ width: `${used}%` }} />
          </div>
          <div className="sp-hero-row">
            <span>{left >= 0 ? `${money(left)} left` : `${money(-left)} over budget`}</span>
            <label>
              Budget ₹
              <input type="number" min="0" value={budget || ""}
                onChange={(e) => setBudget(Number(e.target.value))} />
            </label>
          </div>
        </section>

        <form className="sp-card sp-form" onSubmit={add}>
          <input placeholder="What did you spend on?" aria-label="Title"
            value={form.title} onChange={change("title")} />
          <input type="number" min="0.01" step="0.01" placeholder="Amount ₹" aria-label="Amount"
            value={form.amount} onChange={change("amount")} />
          <select aria-label="Category" value={form.category} onChange={change("category")}>
            {Object.keys(CATEGORIES).map((c) => <option key={c}>{c}</option>)}
          </select>
          <input type="date" aria-label="Date" value={form.date} onChange={change("date")} />
          <button disabled={!valid}>Add expense</button>
        </form>

        {byCategory.length > 0 && (
          <section className="sp-card">
            <h2>Where it went</h2>
            {byCategory.map((c) => (
              <div className="sp-cat" key={c.name}>
                <div><span>{c.name}</span><b>{money(c.sum)}</b></div>
                <div className="sp-track">
                  <i style={{ width: `${(c.sum / total) * 100}%`, background: CATEGORIES[c.name] }} />
                </div>
              </div>
            ))}
          </section>
        )}

        <section className="sp-card">
          <div className="sp-head">
            <h2>Transactions</h2>
            <button className="sp-link" onClick={exportCsv} disabled={!monthItems.length}>
              Export CSV
            </button>
          </div>
          {!monthItems.length && <p className="sp-empty">No expenses for this month yet.</p>}
          <ul>
            {monthItems.map((i) => (
              <li key={i.id}>
                <span className="sp-icon" style={{ background: CATEGORIES[i.category] }}>
                  {i.category[0]}
                </span>
                <div className="sp-info">
                  <p>{i.title}</p>
                  <small>{i.category} · {i.date}</small>
                </div>
                <b>{money(i.amount)}</b>
                <button className="sp-del" aria-label={`Delete ${i.title}`}
                  onClick={() => setItems(items.filter((x) => x.id !== i.id))}>✕</button>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}