import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend,
} from 'recharts';

const PALETTE = ['#c6491d', '#3f6650', '#b8862b', '#6b8f7a', '#e0824f', '#8a6b2f', '#455e4f'];

export function CategoryPie({ data }) {
  if (!data.length) return <EmptyChart label="category distribution" />;
  return (
    <ResponsiveContainer width="100%" height={260}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label>
          {data.map((entry, i) => (
            <Cell key={entry.name} fill={PALETTE[i % PALETTE.length]} />
          ))}
        </Pie>
        <Tooltip />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function CareerProgressChart({ data, mode }) {
  if (!data.length || (mode === 'monthly' && data.every((d) => d.count === 0))) {
    return <EmptyChart label="career progress" />;
  }
  if (mode === 'yearly') {
    return (
      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#dce1d9" />
          <XAxis dataKey="label" stroke="#445248" />
          <YAxis allowDecimals={false} stroke="#445248" />
          <Tooltip />
          <Line type="monotone" dataKey="count" stroke="#c6491d" strokeWidth={2} dot={{ r: 4 }} name="Cumulative milestones" />
        </LineChart>
      </ResponsiveContainer>
    );
  }
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="#dce1d9" />
        <XAxis dataKey="label" stroke="#445248" interval={0} angle={-35} textAnchor="end" height={50} />
        <YAxis allowDecimals={false} stroke="#445248" />
        <Tooltip />
        <Bar dataKey="count" fill="#c6491d" radius={[4, 4, 0, 0]} name="Milestones logged" />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function HorizontalBarChart({ data, color = '#3f6650' }) {
  if (!data.length) return <EmptyChart label="data" />;
  const sorted = [...data].sort((a, b) => b.value - a.value).slice(0, 8);
  return (
    <ResponsiveContainer width="100%" height={Math.max(220, sorted.length * 34)}>
      <BarChart data={sorted} layout="vertical" margin={{ left: 40 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#dce1d9" />
        <XAxis type="number" allowDecimals={false} stroke="#445248" />
        <YAxis type="category" dataKey="name" width={110} stroke="#445248" />
        <Tooltip />
        <Bar dataKey="value" fill={color} radius={[0, 4, 4, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function EmptyChart({ label }) {
  return <div className="empty-state">No {label} yet — add a few milestones to see this chart light up.</div>;
}
