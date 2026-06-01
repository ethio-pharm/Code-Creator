import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import api from "../lib/api";

interface Category { id: string; name: string; }
interface Supplier { id: string; companyName: string; }

const UNITS = ["Tablets","Capsules","Syrup (ml)","Injection (ml)","Cream (g)","Tube","Inhaler","Drops (ml)","Suppositories","Sachets","Patches","Powder (g)"];
const inputCls = "w-full px-3 py-2 rounded-lg border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring";

function FormSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-6">
      <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3 pb-2 border-b border-border">{title}</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">{children}</div>
    </div>
  );
}

function Field({ label, wide, children }: { label: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <div className={wide ? "sm:col-span-2 lg:col-span-3" : ""}>
      <label className="block text-sm font-medium text-foreground mb-1.5">{label}</label>
      {children}
    </div>
  );
}

export default function AddMedicinePage() {
  const [, navigate] = useLocation();
  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "", genericName: "", brandName: "", categoryId: "", supplierId: "",
    barcode: "", batchNumber: "", expiryDate: "", purchasePrice: "", sellingPrice: "",
    quantity: "0", minimumStock: "10", unit: "Tablets", description: "",
  });

  useEffect(() => {
    api.get<Category[]>("/v1/categories").then((r) => setCategories(r.data));
    api.get("/v1/suppliers").then((r) => {
      const d = r.data as { data?: Supplier[] } | Supplier[];
      setSuppliers(Array.isArray(d) ? d : (d.data ?? []));
    }).catch(() => {});
  }, []);

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setError("");
    if (!form.name.trim()) { setError("Medicine name is required"); return; }
    if (!form.sellingPrice) { setError("Selling price is required"); return; }
    setLoading(true);
    try {
      const payload: Record<string, unknown> = {
        name: form.name.trim(), sellingPrice: form.sellingPrice, unit: form.unit,
        quantity: parseInt(form.quantity) || 0, minimumStock: parseInt(form.minimumStock) || 10,
      };
      if (form.genericName) payload.genericName = form.genericName;
      if (form.brandName) payload.brandName = form.brandName;
      if (form.categoryId) payload.categoryId = form.categoryId;
      if (form.supplierId) payload.supplierId = form.supplierId;
      if (form.barcode) payload.barcode = form.barcode;
      if (form.batchNumber) payload.batchNumber = form.batchNumber;
      if (form.expiryDate) payload.expiryDate = form.expiryDate;
      if (form.purchasePrice) payload.purchasePrice = form.purchasePrice;
      if (form.description) payload.description = form.description;
      await api.post("/v1/medicines", payload);
      navigate("/medicines");
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      setError(msg ?? "Failed to create medicine");
    } finally { setLoading(false); }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Add Medicine</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Register a new medicine in inventory</p>
        </div>
        <Link href="/medicines" className="px-4 py-2 text-sm font-medium rounded-lg border border-border bg-background hover:bg-muted text-foreground transition-colors">
          ← Back
        </Link>
      </div>

      {error && <div className="mb-4 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm">{error}</div>}

      <form onSubmit={handleSubmit} className="bg-card border border-card-border rounded-xl p-6 shadow-sm">
        <FormSection title="Basic Information">
          <Field label="Medicine Name *" wide>
            <input className={inputCls} value={form.name} onChange={set("name")} placeholder="e.g. Amoxicillin 500mg" required />
          </Field>
          <Field label="Generic Name">
            <input className={inputCls} value={form.genericName} onChange={set("genericName")} placeholder="e.g. Amoxicillin" />
          </Field>
          <Field label="Brand Name">
            <input className={inputCls} value={form.brandName} onChange={set("brandName")} placeholder="e.g. Amoxil" />
          </Field>
          <Field label="Category">
            <select className={inputCls} value={form.categoryId} onChange={set("categoryId")}>
              <option value="">Select category…</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Supplier">
            <select className={inputCls} value={form.supplierId} onChange={set("supplierId")}>
              <option value="">Select supplier…</option>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.companyName}</option>)}
            </select>
          </Field>
          <Field label="Unit *">
            <select className={inputCls} value={form.unit} onChange={set("unit")}>
              {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
          </Field>
        </FormSection>

        <FormSection title="Batch & Expiry">
          <Field label="Barcode">
            <input className={inputCls} value={form.barcode} onChange={set("barcode")} placeholder="Scan or enter barcode" />
          </Field>
          <Field label="Batch Number">
            <input className={inputCls} value={form.batchNumber} onChange={set("batchNumber")} placeholder="e.g. B2024-001" />
          </Field>
          <Field label="Expiry Date">
            <input type="date" className={inputCls} value={form.expiryDate} onChange={set("expiryDate")} />
          </Field>
        </FormSection>

        <FormSection title="Pricing & Stock">
          <Field label="Purchase Price (ETB)">
            <input type="number" step="0.01" min="0" className={inputCls} value={form.purchasePrice} onChange={set("purchasePrice")} placeholder="0.00" />
          </Field>
          <Field label="Selling Price (ETB) *">
            <input type="number" step="0.01" min="0" className={inputCls} value={form.sellingPrice} onChange={set("sellingPrice")} placeholder="0.00" required />
          </Field>
          <Field label="Current Stock">
            <input type="number" min="0" className={inputCls} value={form.quantity} onChange={set("quantity")} />
          </Field>
          <Field label="Minimum Stock Alert">
            <input type="number" min="0" className={inputCls} value={form.minimumStock} onChange={set("minimumStock")} />
          </Field>
        </FormSection>

        <div className="mb-6">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3 pb-2 border-b border-border">Notes</h3>
          <textarea
            className={`${inputCls} resize-none`}
            value={form.description}
            onChange={set("description")}
            placeholder="Optional notes about this medicine…"
            rows={3}
          />
        </div>

        <div className="flex justify-end gap-3 pt-2 border-t border-border">
          <Link href="/medicines" className="px-4 py-2 text-sm font-medium rounded-lg border border-border bg-background hover:bg-muted text-foreground transition-colors">
            Cancel
          </Link>
          <button type="submit" disabled={loading} className="px-5 py-2 text-sm font-medium rounded-lg bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-60 transition-opacity">
            {loading ? "Saving…" : "Add Medicine"}
          </button>
        </div>
      </form>
    </div>
  );
}
