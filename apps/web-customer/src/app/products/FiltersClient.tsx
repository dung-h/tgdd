"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { Brand, Category } from "@/lib/api";

type Sort = "newest" | "price_asc" | "price_desc";

function nonEmpty(v: string) {
  const s = v.trim();
  return s.length ? s : "";
}

export function FiltersClient(props: {
  categories: Category[];
  brands: Brand[];
  initial: {
    q: string;
    categorySlug: string;
    brandSlug: string;
    sort: Sort;
  };
}) {
  const router = useRouter();

  const [q, setQ] = useState(props.initial.q);
  const [categorySlug, setCategorySlug] = useState(props.initial.categorySlug);
  const [brandSlug, setBrandSlug] = useState(props.initial.brandSlug);
  const [sort, setSort] = useState<Sort>(props.initial.sort);

  const applied = useMemo(() => {
    const chips: Array<{ key: string; label: string; href: string }> = [];
    const base = new URLSearchParams();
    if (nonEmpty(props.initial.q)) base.set("q", props.initial.q);
    if (nonEmpty(props.initial.categorySlug)) base.set("categorySlug", props.initial.categorySlug);
    if (nonEmpty(props.initial.brandSlug)) base.set("brandSlug", props.initial.brandSlug);
    if (nonEmpty(props.initial.sort) && props.initial.sort !== "newest") base.set("sort", props.initial.sort);

    const clearKey = (k: "q" | "categorySlug" | "brandSlug" | "sort") => {
      const next = new URLSearchParams(base.toString());
      next.delete(k);
      const qs = next.toString();
      return qs ? `/products?${qs}` : "/products";
    };

    if (nonEmpty(props.initial.q)) {
      chips.push({ key: "q", label: `Keyword: ${props.initial.q}`, href: clearKey("q") });
    }
    if (nonEmpty(props.initial.categorySlug)) {
      const cs = props.initial.categorySlug;
      const name = props.categories.find((c) => c.slug === cs)?.name ?? cs;
      chips.push({ key: "categorySlug", label: `Category: ${name}`, href: clearKey("categorySlug") });
    }
    if (nonEmpty(props.initial.brandSlug)) {
      const bs = props.initial.brandSlug;
      const name = props.brands.find((b) => b.slug === bs)?.name ?? bs;
      chips.push({ key: "brandSlug", label: `Brand: ${name}`, href: clearKey("brandSlug") });
    }
    if (nonEmpty(props.initial.sort) && props.initial.sort !== "newest") {
      const s = props.initial.sort;
      const label = s === "price_asc" ? "Price: low to high" : s === "price_desc" ? "Price: high to low" : s;
      chips.push({ key: "sort", label: `Sort: ${label}`, href: clearKey("sort") });
    }

    return chips;
  }, [props.initial, props.categories, props.brands]);

  function push() {
    const qs = new URLSearchParams();
    if (nonEmpty(q)) qs.set("q", nonEmpty(q));
    if (nonEmpty(categorySlug)) qs.set("categorySlug", categorySlug);
    if (nonEmpty(brandSlug)) qs.set("brandSlug", brandSlug);
    if (sort && sort !== "newest") qs.set("sort", sort);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    router.push(`/products${suffix}`);
  }

  return (
    <section className="filter-bar mt-6 p-4 sm:p-5 lg:sticky lg:top-[96px] lg:z-20">
      <form
        className="grid gap-3 md:grid-cols-4"
        onSubmit={(e) => {
          e.preventDefault();
          push();
        }}
      >
        <label className="grid gap-1 text-sm text-[color:var(--muted)]">
          Keyword
          <input
            className="input"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="iphone, samsung..."
          />
        </label>

        <label className="grid gap-1 text-sm text-[color:var(--muted)]">
          Category
          <select
            className="select"
            value={categorySlug}
            onChange={(e) => setCategorySlug(e.target.value)}
          >
            <option value="">All</option>
            {props.categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </label>

        <label className="grid gap-1 text-sm text-[color:var(--muted)]">
          Brand
          <select
            className="select"
            value={brandSlug}
            onChange={(e) => setBrandSlug(e.target.value)}
          >
            <option value="">All</option>
            {props.brands.map((b) => (
              <option key={b.id} value={b.slug}>
                {b.name}
              </option>
            ))}
          </select>
        </label>

        <label className="grid gap-1 text-sm text-[color:var(--muted)]">
          Sort
          <select
            className="select"
            value={sort}
            onChange={(e) => setSort(e.target.value as Sort)}
          >
            <option value="newest">Newest</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
          </select>
        </label>

        <div className="md:col-span-4 flex flex-wrap items-center gap-2">
          <button className="btn btn-primary" type="submit">
            Apply
          </button>
          <button
            className="btn"
            type="button"
            onClick={() => {
              setQ("");
              setCategorySlug("");
              setBrandSlug("");
              setSort("newest");
              router.push("/products");
            }}
          >
            Reset
          </button>
          <span className="text-xs text-[color:var(--muted2)]">
            Active filters: {applied.length}
          </span>
        </div>
      </form>

      {applied.length ? (
        <div className="mt-4 flex flex-wrap gap-2">
          {applied.map((c) => (
            <Link key={c.key} className="chip chip-active" href={c.href} title="Remove filter">
              {c.label} x
            </Link>
          ))}
        </div>
      ) : (
        <div className="mt-4 text-xs text-[color:var(--muted2)]">
          Tip: hover product cards to quick-add with quantity.
        </div>
      )}
    </section>
  );
}

