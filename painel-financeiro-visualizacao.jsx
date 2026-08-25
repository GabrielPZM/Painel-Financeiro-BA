import { useState, useEffect, useMemo } from "react";
import {
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, BarChart, Cell,
} from "recharts";

const NAVY = "#1E2761";
const NAVY_SOFT = "#3E5CA3";
const ICE = "#CADCFC";
const GREEN = "#1B7A4C";
const RED = "#B3382C";
const GRAY = "#5B6472";
const BG = "#F5F7FB";
const CARD = "#FFFFFF";
const BORDER = "#E1E4EA";
const TEXT = "#2C2C2A";

const CATEGORY_KEYS = [
  ["adm", "ADM"],
  ["bancarias", "Bancárias"],
  ["comissoes", "Comissões"],
  ["gerais", "Gerais"],
  ["impostos", "Impostos"],
  ["marketing", "Marketing"],
  ["operacao", "Operação"],
  ["pessoas", "Pessoas"],
  ["distribuicaoLucros", "Distribuição de Lucros"],
  ["tecnologia", "Tecnologia"],
];

const DEFAULT_MONTHS = [
  { id: "2026-01", label: "Jan/26", novaGestao: false, receita: 350802.31, despesa: 361723.74,
    cat: { adm: 48500.89, bancarias: 2533.39, comissoes: 6050.00, gerais: 89149.24, impostos: 85922.47, marketing: 8500.00, operacao: 18437.32, pessoas: 88397.41, distribuicaoLucros: 0, tecnologia: 14233.02 } },
  { id: "2026-02", label: "Fev/26", novaGestao: false, receita: 236248.19, despesa: 267840.71,
    cat: { adm: 36982.83, bancarias: 2446.48, comissoes: 6900.00, gerais: 56952.20, impostos: 75741.13, marketing: 8500.00, operacao: 5290.87, pessoas: 60994.44, distribuicaoLucros: 0, tecnologia: 14032.76 } },
  { id: "2026-03", label: "Mar/26", novaGestao: true, receita: 298095.65, despesa: 258420.85,
    cat: { adm: 30267.90, bancarias: 2572.11, comissoes: 5750.00, gerais: 56524.95, impostos: 60600.13, marketing: 8500.00, operacao: 5226.82, pessoas: 55302.47, distribuicaoLucros: 20000.00, tecnologia: 13676.47 } },
  { id: "2026-04", label: "Abr/26", novaGestao: true, receita: 265834.10, despesa: 268428.68,
    cat: { adm: 34595.69, bancarias: 2329.88, comissoes: 6650.00, gerais: 75272.09, impostos: 69047.60, marketing: 0, operacao: 18346.54, pessoas: 43125.55, distribuicaoLucros: 10000.00, tecnologia: 9061.83 } },
  { id: "2026-05", label: "Mai/26", novaGestao: true, receita: 365567.63, despesa: 270765.61,
    cat: { adm: 29387.76, bancarias: 2581.38, comissoes: 11350.00, gerais: 84262.31, impostos: 69600.22, marketing: 6000.00, operacao: 5297.98, pessoas: 42983.77, distribuicaoLucros: 10000.00, tecnologia: 9302.69 } },
  { id: "2026-06", label: "Jun/26", novaGestao: true, receita: 357675.71, despesa: 285507.75,
    cat: { adm: 37372.36, bancarias: 2705.78, comissoes: 9450.00, gerais: 54147.18, impostos: 79922.44, marketing: 2500.00, operacao: 3539.96, pessoas: 58377.77, distribuicaoLucros: 20000.00, tecnologia: 17492.26 } },
  { id: "2026-07", label: "Jul/26", novaGestao: true, receita: 403723.68, despesa: 283894.31,
    cat: { adm: 16821.59, bancarias: 2523.58, comissoes: 11650.00, gerais: 82846.74, impostos: 89905.75, marketing: 0, operacao: 5402.26, pessoas: 50927.40, distribuicaoLucros: 10000.00, tecnologia: 13816.99 } },
];

const STORAGE_KEY = "brasil-aduana-financeiro-mensal";

function fmtBRL(v) {
  if (v === null || v === undefined || Number.isNaN(v)) return "—";
  return "R$ " + Math.round(v).toLocaleString("pt-BR");
}
function fmtBRLFull(v) {
  if (v === null || v === undefined || Number.isNaN(v)) return "—";
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
function fmtPct(v) {
  if (v === null || v === undefined || Number.isNaN(v)) return "—";
  return (v >= 0 ? "+" : "") + v.toFixed(1).replace(".", ",") + "%";
}

export default function Dashboard() {
  const [months, setMonths] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [catView, setCatView] = useState("acumulado");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await window.storage.get(STORAGE_KEY, true);
        if (!cancelled) {
          if (res && res.value) {
            setMonths(JSON.parse(res.value));
          } else {
            setMonths(DEFAULT_MONTHS);
          }
          setLoaded(true);
        }
      } catch (e) {
        if (!cancelled) {
          setMonths(DEFAULT_MONTHS);
          setLoaded(true);
        }
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const sorted = useMemo(() => (months || []).slice().sort((a, b) => a.id.localeCompare(b.id)), [months]);

  const totals = useMemo(() => {
    const receita = sorted.reduce((s, m) => s + (m.receita || 0), 0);
    const despesa = sorted.reduce((s, m) => s + (m.despesa || 0), 0);
    const nova = sorted.filter((m) => m.novaGestao);
    const margemMedia = nova.length
      ? nova.reduce((s, m) => s + (m.receita ? (m.receita - m.despesa) / m.receita * 100 : 0), 0) / nova.length
      : null;
    return { receita, despesa, resultado: receita - despesa, margemMedia, mesesNova: nova.length };
  }, [sorted]);

  const chartData = sorted.map((m) => ({
    label: m.label,
    Entradas: Math.round(m.receita || 0),
    Saídas: Math.round(m.despesa || 0),
    Resultado: Math.round((m.receita || 0) - (m.despesa || 0)),
  }));

  const catMonths = catView === "acumulado" ? sorted : sorted.filter((m) => m.id === catView);
  const catData = CATEGORY_KEYS.map(([key, name]) => ({
    name,
    valor: Math.round(catMonths.reduce((s, m) => s + (m.cat && m.cat[key] ? Number(m.cat[key]) : 0), 0)),
  })).filter((d) => d.valor > 0).sort((a, b) => b.valor - a.valor);

  if (!loaded) {
    return (
      <div style={{ padding: "3rem", textAlign: "center", color: GRAY, fontFamily: "system-ui, -apple-system, sans-serif" }}>
        Carregando painel financeiro...
      </div>
    );
  }

  return (
    <div style={{ background: BG, minHeight: "100%", fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif", padding: "1.5rem" }}>
      <div style={{ maxWidth: 1180, margin: "0 auto" }}>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: "1.5rem", flexWrap: "wrap", gap: "1rem" }}>
          <div>
            <h1 style={{ fontFamily: "Georgia, 'Times New Roman', serif", fontSize: 28, fontWeight: 700, color: NAVY, margin: 0 }}>
              Painel financeiro
            </h1>
            <p style={{ fontSize: 13, color: GRAY, margin: "4px 0 0" }}>
              Brasil Aduana · somente visualização · {sorted.length} {sorted.length === 1 ? "mês" : "meses"} registrados
            </p>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12, marginBottom: "1.5rem" }}>
          <KpiCard label="Receita acumulada" value={fmtBRL(totals.receita)} color={NAVY} />
          <KpiCard label="Despesa acumulada" value={fmtBRL(totals.despesa)} color={NAVY} />
          <KpiCard label="Resultado acumulado" value={fmtBRL(totals.resultado)} color={totals.resultado >= 0 ? GREEN : RED} />
          <KpiCard
            label={`Margem média · Nova Gestão (${totals.mesesNova} ${totals.mesesNova === 1 ? "mês" : "meses"})`}
            value={totals.margemMedia === null ? "—" : fmtPct(totals.margemMedia)}
            color={totals.margemMedia >= 0 ? GREEN : RED}
          />
        </div>

        <Section title="Resultado mês a mês">
          <div style={{ width: "100%", height: 320 }}>
            <ResponsiveContainer>
              <ComposedChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid stroke={BORDER} vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: GRAY }} axisLine={{ stroke: BORDER }} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: GRAY }} axisLine={false} tickLine={false} tickFormatter={(v) => (v / 1000).toFixed(0) + "k"} />
                <Tooltip formatter={(v) => fmtBRLFull(v)} contentStyle={{ borderRadius: 8, border: `1px solid ${BORDER}`, fontSize: 13 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Entradas" fill={NAVY} radius={[4, 4, 0, 0]} />
                <Bar dataKey="Saídas" fill="#C2543E" radius={[4, 4, 0, 0]} />
                <Line type="monotone" dataKey="Resultado" stroke={GREEN} strokeWidth={2.5} dot={{ r: 4, fill: GREEN }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </Section>

        <Section
          title="Estrutura de despesas"
          right={
            <select
              value={catView}
              onChange={(e) => setCatView(e.target.value)}
              style={{ fontSize: 13, padding: "6px 10px", borderRadius: 6, border: `1px solid ${BORDER}`, color: TEXT, background: "#fff" }}
            >
              <option value="acumulado">Acumulado</option>
              {sorted.map((m) => (
                <option key={m.id} value={m.id}>{m.label}</option>
              ))}
            </select>
          }
        >
          <div style={{ width: "100%", height: Math.max(240, catData.length * 34) }}>
            <ResponsiveContainer>
              <BarChart data={catData} layout="vertical" margin={{ top: 4, right: 40, left: 8, bottom: 4 }}>
                <CartesianGrid stroke={BORDER} horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: GRAY }} axisLine={false} tickLine={false} tickFormatter={(v) => (v / 1000).toFixed(0) + "k"} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: TEXT }} axisLine={false} tickLine={false} width={150} />
                <Tooltip formatter={(v) => fmtBRLFull(v)} contentStyle={{ borderRadius: 8, border: `1px solid ${BORDER}`, fontSize: 13 }} />
                <Bar dataKey="valor" radius={[0, 4, 4, 0]}>
                  {catData.map((d, i) => (
                    <Cell key={i} fill={NAVY_SOFT} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Section>

        <Section title="Meses registrados">
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ background: NAVY }}>
                  {["Mês", "Gestão", "Receita", "Despesa", "Resultado", "Margem"].map((h, i) => (
                    <th key={i} style={{ color: "#fff", textAlign: i >= 2 && i <= 5 ? "right" : "left", padding: "8px 10px", fontWeight: 600, whiteSpace: "nowrap" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sorted.map((m, idx) => {
                  const resultado = (m.receita || 0) - (m.despesa || 0);
                  const margem = m.receita ? (resultado / m.receita) * 100 : 0;
                  return (
                    <tr key={m.id} style={{ background: idx % 2 === 1 ? "#F0F2F8" : "#fff" }}>
                      <td style={{ padding: "8px 10px", color: TEXT }}>{m.label}</td>
                      <td style={{ padding: "8px 10px", color: GRAY }}>{m.novaGestao ? "Nova" : "Antiga"}</td>
                      <td style={{ padding: "8px 10px", textAlign: "right", color: TEXT }}>{fmtBRL(m.receita)}</td>
                      <td style={{ padding: "8px 10px", textAlign: "right", color: TEXT }}>{fmtBRL(m.despesa)}</td>
                      <td style={{ padding: "8px 10px", textAlign: "right", fontWeight: 600, color: resultado >= 0 ? GREEN : RED }}>{fmtBRL(resultado)}</td>
                      <td style={{ padding: "8px 10px", textAlign: "right", fontWeight: 600, color: margem >= 0 ? GREEN : RED }}>{fmtPct(margem)}</td>
                    </tr>
                  );
                })}
                {sorted.length === 0 && (
                  <tr><td colSpan={6} style={{ padding: "1.5rem", textAlign: "center", color: GRAY }}>Nenhum mês registrado ainda.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </Section>

        <p style={{ fontSize: 11, color: GRAY, textAlign: "center", marginTop: "1.5rem" }}>
          Gabriel Santos · Analista Financeiro, Brasil Aduana
        </p>
      </div>
    </div>
  );
}

function KpiCard({ label, value, color }) {
  return (
    <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 10, padding: "14px 16px" }}>
      <p style={{ fontSize: 12, color: GRAY, margin: "0 0 6px" }}>{label}</p>
      <p style={{ fontSize: 24, fontWeight: 700, color, margin: 0, fontFamily: "Georgia, serif" }}>{value}</p>
    </div>
  );
}

function Section({ title, right, children }) {
  return (
    <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 10, padding: "1.25rem", marginBottom: "1.25rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.9rem" }}>
        <h2 style={{ fontSize: 15, fontWeight: 700, color: NAVY, margin: 0 }}>{title}</h2>
        {right}
      </div>
      {children}
    </div>
  );
}
