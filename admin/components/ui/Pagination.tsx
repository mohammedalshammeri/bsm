export default function Pagination({
  page,
  total,
  limit,
  onPage,
}: {
  page: number;
  total: number;
  limit: number;
  onPage: (p: number) => void;
}) {
  const pages = Math.ceil(total / limit);
  if (pages <= 1) return null;
  const start = Math.max(1, page - 2);
  const end = Math.min(pages, page + 2);
  return (
    <div className="flex items-center gap-1 justify-end mt-4">
      <button
        onClick={() => onPage(page - 1)}
        disabled={page === 1}
        className="px-3 py-1.5 text-sm border rounded disabled:opacity-40 hover:bg-gray-50"
      >
        السابق
      </button>
      {Array.from({ length: end - start + 1 }, (_, i) => start + i).map((p) => (
        <button
          key={p}
          onClick={() => onPage(p)}
          className={`px-3 py-1.5 text-sm border rounded ${
            p === page ? 'bg-blue-600 text-white border-blue-600' : 'hover:bg-gray-50'
          }`}
        >
          {p}
        </button>
      ))}
      <button
        onClick={() => onPage(page + 1)}
        disabled={page === pages}
        className="px-3 py-1.5 text-sm border rounded disabled:opacity-40 hover:bg-gray-50"
      >
        التالي
      </button>
    </div>
  );
}
