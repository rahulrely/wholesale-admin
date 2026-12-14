import type { CSSProperties } from "react";
import type { CustomerAccountCredentialsData } from "@/types/customer-account";

const reset: CSSProperties = { margin: 0, padding: 0, boxSizing: "border-box" };
const label: CSSProperties = { ...reset, fontSize: 10, color: "#64748b", fontWeight: 600, textTransform: "uppercase", letterSpacing: ".4px", marginBottom: 3 };
const sectionTitle: CSSProperties = { ...reset, fontSize: 10, textTransform: "uppercase", letterSpacing: "1.2px", color: "#64748b", fontWeight: "bold", paddingBottom: 5, borderBottom: "1px solid #e2e8f0", marginBottom: 8 };
const section: CSSProperties = { ...reset, marginBottom: 12, minWidth: 0 };
const field: CSSProperties = { ...reset, marginBottom: 7, minWidth: 0 };
const value: CSSProperties = { ...reset, fontSize: 14, fontWeight: 600, lineHeight: 1.35, overflowWrap: "anywhere" };
const address: CSSProperties = { ...reset, fontSize: 13, lineHeight: 1.45, color: "#334155", overflowWrap: "anywhere", whiteSpace: "pre-line" };

/** Inline-style rendition of the supplied customer-account HTML template. */
export function CustomerAccountTemplate({ data }: { data: CustomerAccountCredentialsData }) {
  return (
    <main id="customer-account-card" style={{ ...reset, width: 650, maxWidth: 650, background: "#fff", border: "1px solid #e2e8f0", borderRadius: 10, overflow: "hidden", color: "#111827", fontFamily: "Arial, Helvetica, sans-serif" }}>
      <div style={{ ...reset, padding: 16 }}>
        <section style={{ ...section, textAlign: "center", marginBottom: 14 }}>
          <span style={{ ...reset, display: "inline-block", background: "#dcfce7", color: "#166534", padding: "4px 10px", borderRadius: 4, fontSize: 10, fontWeight: "bold", letterSpacing: 1, marginBottom: 6 }}>ACCOUNT CREATED</span>
          <h1 style={{ ...reset, fontSize: 22, lineHeight: 1.2 }}>Welcome to {data.ownerName || "OCTEN"}</h1>
        </section>

        <section style={section}>
          <h2 style={sectionTitle}>Login Credentials</h2>
          <div style={{ ...reset, background: "#f8fafc", border: "1px solid #cbd5e1", borderRadius: 6, padding: "10px 12px" }}>
            <div style={label}>Login ID</div>
            <div style={{ ...reset, fontFamily: "Consolas, monospace", fontSize: 18, fontWeight: "bold", color: "#0f172a", overflowWrap: "anywhere", lineHeight: 1.3 }}>{data.loginId}</div>
            <hr style={{ ...reset, border: 0, borderTop: "1px dashed #cbd5e1", margin: "8px 0" }} />
            <div style={label}>Temporary Password</div>
            <div style={{ ...reset, fontFamily: "Consolas, monospace", fontSize: 18, fontWeight: "bold", color: "#0f172a", overflowWrap: "anywhere", lineHeight: 1.3 }}>{data.temporaryPassword}</div>
          </div>
        </section>

        <div style={{ ...reset, display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)", gap: 12 }}>
          <section style={section}>
            <h2 style={sectionTitle}>Outlet Details</h2>
            <div style={field}>
              <div style={label}>Outlet Name</div>
              <div style={value}>{data.outletName || "—"}</div>
            </div>
            <div style={{ ...field, marginBottom: 0 }}>
              <div style={label}>Shop Address</div>
              <div style={address}>{data.shopAddress || "—"}{"\n"}Kushinagar - Uttar Pradesh{"\n"}India</div>
            </div>
          </section>
          <section style={{ ...section, borderLeft: "1px solid #e2e8f0", paddingLeft: 12 }}>
            <h2 style={sectionTitle}>Billing Details</h2>
            <div style={field}>
              <div style={label}>Billing Name</div>
              <div style={value}>{data.billingName || "—"}</div>
            </div>
            <div style={{ ...field, marginBottom: 0 }}>
              <div style={label}>Billing Address</div>
              <div style={address}>{data.billingAddress || "—"}{"\n"}Kushinagar - Uttar Pradesh{"\n"}India</div>
            </div>
          </section>
        </div>

        <section style={section}>
          <h2 style={sectionTitle}>Registered Contact Details</h2>
          <div style={{ ...reset, display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)", gap: 12 }}>
            <div style={field}>
              <div style={label}>Mobile Number</div>
              <div style={value}>{data.mobileNumber || "—"}</div>
            </div>
            <div style={{ ...field, marginBottom: 0, borderLeft: "1px solid #e2e8f0", paddingLeft: 12 }}>
              <div style={label}>Email Address</div>
              <div style={value}>{data.email || "Not provided"}</div>
            </div>
          </div>
        </section>

        <section style={{ ...reset, background: "#fffbeb", border: "1px solid #fde68a", borderLeft: "3px solid #d97706", borderRadius: 5, padding: "8px 10px", fontSize: 12, lineHeight: 1.4, color: "#78350f" }}>
          <strong style={reset}>Important:</strong> Change your temporary password immediately after your first login.
        </section>
      </div>
      <footer style={{ ...reset, background: "#f8fafc", borderTop: "1px solid #e2e8f0", padding: "8px 12px", textAlign: "center", color: "#64748b", fontSize: 10, lineHeight: 1.4 }}>
        <strong style={{ ...reset, color: "#334155" }}>Confidential</strong> — For the account holder only. Do not share.
      </footer>
    </main>
  );
}
