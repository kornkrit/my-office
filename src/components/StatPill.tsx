export function StatPill({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <span className={`${color} font-medium`}>
      <span className="text-gray-500 font-normal">{label} </span>
      {value}
    </span>
  );
}
