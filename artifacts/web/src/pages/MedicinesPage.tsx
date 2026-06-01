import { useState, useEffect, useCallback } from "react";
import { Link, useLocation } from "wouter";
import api from "../lib/api";

interface Category { id: string; name: string; }

interface Medicine {
  id: string; name: string; genericName: string | null; brandName: string | null;
  barcode: string | null; categoryId: string | null; categoryName: string | null;
  sellingPrice: string; purchasePrice: string; quantity: number; minimumStock: number;
  unit: string; expiryDate: string | null; batchNumber: string | null;
  isLowStock: boolean; isExpired: boolean;
}

interface MedicineListResponse { data: Medicine[]; total: number; page: number; limit: number; }

export default function MedicinesPage() {
  const [, navigate] = useLocation();
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [filterLowStock, setFilterLowStock] = useState(false);
  const [filterExpired, setFilterExpired] = useState(false);
  const [page, setPage] = useState(1);
  const limit = 50;
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<string>("");
  const [deleting, setDeleting] = useState(false);

  const fetchMedicines = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const params = new URLSearchParams();
      if (search) params.set("q", search);
      if (categoryId) params.set("categoryId", categoryId);
      if (filterLowStock) params.set("lowStock", "true");
      if (filterExpired) params.set("expired", "true");
      params.set("page", String(page));
      params.set("limit", String(limit));
      const res = await api.get<MedicineListResponse>(`/v1/medicines?${params}`);
      setMedicines(res.data.data); setTotal(res.data.total);
    } catch { setError("Failed to load medicines"); }
    finally { setLoading(false); }
  }, [search, categoryId, filterLowStock, filterExpired, page]);

  useEffect(() => { api.get<Category[]>("/v1/categories").then((r) => setCategories(r.data)); }, []);
  useEffect(() => { setPage(1); }, [search, categoryId, filterLowStock, filterExpired]);
  useEffect(() => { fetchMedicines(); }, [fetchMedicines]);

  const confirmDelete = (id: string, name: string) => { setDeleteConfirm(id); setDeleteTarget(name); };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    setDeleting(true);
    try {
      await api.delete(`/v1/medicines/${deleteConfirm}`);
      setDeleteConfirm(null); fetchMedicines();
    } catch { setError("Failed to delete medicine"); }
    finally { setDeleting(false); }
  };

  const totalPages = Math.ceil(total / limit);
  const fmtPrice = (p: string) => `${parseFloat(p).toFixed(2)} ETB`;

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Medicines</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{total} medicines in inventory</p>
        </div>
        <Link href="/medicines/add" className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity">
          + Add Medicine
        </Link>
      </div>

      {/* Filters */}
      <div className="bg-card border border-card-border rounded-xl p-4 mb-5 flex flex-wrap gap-3 items-center">
        <input
          type="text"
          className="flex-1 min-w-48 px-3 py-2 rounded-lg border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          placeholder="Search name, generic, barcode…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="px-3 py-2 rounded-lg border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
        >
          <option value="">All Categories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input type="checkbox" checked={filterLowStock} onChange={(e) => setFilterLowStock(e.target.checked)} className="rounded" />
          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">Low Stock</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input type="checkbox" checked={filterExpired} onChange={(e) => setFilterExpired(e.target.checked)} className="rounded" />
          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-red-100 text-red-800 border border-red-200">Expired</span>
        </label>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm">{error}</div>
      )}

      {/* Table */}
      <div className="bg-card border border-card-border rounded-xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-muted-foreground">Loading medicines…</div>
        ) : medicines.length === 0 ? (
          <div className="p-16 text-center">
            <div className="text-5xl mb-4">💊</div>
            <p className="text-muted-foreground mb-4">No medicines found</p>
            <Link href="/medicines/add" className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90">
              Add first medicine
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 border-b border-border">
                <tr>
                  {["Name","Generic / Brand","Category","Barcode","Stock","Sell Price","Expiry","Status","Actions"].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {medicines.map((m) => (
                  <tr
                    key={m.id}
                    className={
                      m.isExpired
                        ? "bg-red-50/60 hover:bg-red-50"
                        : m.isLowStock
                        ? "bg-amber-50/60 hover:bg-amber-50"
                        : "hover:bg-muted/30"
                    }
                  >
                    <td className="px-4 py-3">
                      <div className="font-medium text-foreground">{m.name}</div>
                      {m.batchNumber && <div className="text-xs text-muted-foreground mt-0.5">Batch: {m.batchNumber}</div>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-foreground">{m.genericName ?? "—"}</div>
                      {m.brandName && <div className="text-xs text-muted-foreground mt-0.5">{m.brandName}</div>}
                    </td>
                    <td className="px-4 py-3 text-foreground">{m.categoryName ?? "—"}</td>
                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{m.barcode ?? "—"}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-block px-2 py-0.5 rounded-md text-xs font-semibold ${m.isLowStock ? "bg-amber-100 text-amber-800" : "bg-green-100 text-green-800"}`}>
                        {m.quantity} {m.unit}
                      </span>
                      <div className="text-xs text-muted-foreground mt-0.5">min {m.minimumStock}</div>
                    </td>
                    <td className="px-4 py-3 text-foreground font-medium">{fmtPrice(m.sellingPrice)}</td>
                    <td className="px-4 py-3">
                      {m.expiryDate
                        ? <span className={m.isExpired ? "text-red-600 font-medium" : "text-foreground"}>{m.expiryDate}</span>
                        : <span className="text-muted-foreground">—</span>}
                    </td>
                    <td className="px-4 py-3">
                      {m.isExpired && <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-red-100 text-red-800">Expired</span>}
                      {m.isLowStock && !m.isExpired && <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">Low Stock</span>}
                      {!m.isExpired && !m.isLowStock && <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-green-100 text-green-800">OK</span>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          className="px-2.5 py-1 text-xs font-medium rounded-md border border-border bg-background hover:bg-muted text-foreground transition-colors"
                          onClick={() => navigate(`/medicines/${m.id}/edit`)}
                        >
                          Edit
                        </button>
                        <button
                          className="px-2.5 py-1 text-xs font-medium rounded-md bg-red-50 border border-red-200 text-red-700 hover:bg-red-100 transition-colors"
                          onClick={() => confirmDelete(m.id, m.name)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-4 mt-5">
          <button
            className="px-4 py-2 text-sm font-medium rounded-lg border border-border bg-background hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed"
            disabled={page === 1}
            onClick={() => setPage((p) => p - 1)}
          >← Prev</button>
          <span className="text-sm text-muted-foreground">Page {page} of {totalPages}</span>
          <button
            className="px-4 py-2 text-sm font-medium rounded-lg border border-border bg-background hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed"
            disabled={page === totalPages}
            onClick={() => setPage((p) => p + 1)}
          >Next →</button>
        </div>
      )}

      {/* Delete Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={() => setDeleteConfirm(null)}>
          <div className="bg-card border border-card-border rounded-2xl p-6 w-full max-w-sm shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-semibold text-foreground mb-2">Delete Medicine?</h3>
            <p className="text-sm text-muted-foreground mb-6">
              <strong className="text-foreground">{deleteTarget}</strong> will be removed from inventory. This cannot be undone.
            </p>
            <div className="flex gap-3 justify-end">
              <button className="px-4 py-2 text-sm font-medium rounded-lg border border-border bg-background hover:bg-muted" onClick={() => setDeleteConfirm(null)}>Cancel</button>
              <button className="px-4 py-2 text-sm font-medium rounded-lg bg-destructive text-destructive-foreground hover:opacity-90 disabled:opacity-60" disabled={deleting} onClick={handleDelete}>
                {deleting ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
