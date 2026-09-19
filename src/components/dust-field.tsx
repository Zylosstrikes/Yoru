export function DustField() {
  return (
    <div className="dust-field pointer-events-none" aria-hidden="true">
      {Array.from({ length: 14 }, (_, i) => (
        <span key={i} />
      ))}
    </div>
  );
}
