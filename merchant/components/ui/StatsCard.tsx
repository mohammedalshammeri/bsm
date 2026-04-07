export default function StatsCard({ title, value, sub, color = 'emerald' }: {
  title: string; value: string | number; sub?: string;
  color?: 'emerald' | 'blue' | 'yellow' | 'red' | 'purple';
}) {
  const bar: Record<string, string> = {
    emerald: 'bg-emerald-500', blue: 'bg-blue-500',
    yellow: 'bg-yellow-500', red: 'bg-red-500', purple: 'bg-purple-500',
  };
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 relative overflow-hidden">
      <div className={`absolute top-0 left-0 w-1 h-full ${bar[color]}`} />
      <p className="text-xs text-gray-500 font-medium">{title}</p>
      <p className="text-2xl font-bold text-gray-800 mt-1">{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
  );
}
