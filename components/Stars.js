export default function Stars({ value = 0, count = 0 }) {
  const full = Math.round(Number(value) || 0);
  return (
    <span className="text-sm text-amber-700">
      {"★".repeat(full)}{"☆".repeat(5 - full)}{" "}
      <span className="text-gray-600">
        {Number(value) ? Number(value).toFixed(1) : "No reviews"}{count ? ` (${count})` : ""}
      </span>
    </span>
  );
}