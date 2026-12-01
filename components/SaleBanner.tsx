export default function SaleBanner({ text }: { text: string }) {
  return (
    <div
      className="px-4 py-2.5 text-center text-xs font-bold uppercase tracking-[0.2em]"
      style={{ background: "#000", color: "#fff", borderBottom: "1px solid rgba(255,255,255,0.15)" }}
    >
      {text}
    </div>
  );
}