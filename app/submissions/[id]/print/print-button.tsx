"use client";

// Bouton client : un Server Component ne peut pas porter de onClick
export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      style={{ padding: "8px 16px", borderRadius: 8, background: "#14683C", color: "#fff", fontSize: 13, fontWeight: 600, border: "none", cursor: "pointer" }}
    >
      Imprimer
    </button>
  );
}
