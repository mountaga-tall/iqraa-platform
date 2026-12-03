"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { formatXof } from "@/lib/money";
import type { Locale } from "@/i18n/config";

type Book = { id: string; slug: string; author_name: string; price_xof: number; cover_url: string | null; category_name: string | null; title: string; description: string | null };
type Category = { id: string; name: string };
type Props = { books: Book[]; categories: Category[]; locale: Locale };

const labels = {
  fr: { search: "Rechercher un ouvrage ou un auteur", category: "Toutes les catégories", empty: "Aucun ouvrage ne correspond à votre recherche.", discover: "Découvrir" },
  en: { search: "Search books or authors", category: "All categories", empty: "No books match your search.", discover: "Discover" },
  ar: { search: "ابحث عن كتاب أو مؤلف", category: "جميع التصنيفات", empty: "لا توجد كتب مطابقة لبحثك.", discover: "اكتشف" }
} as const;

export function CatalogueExplorer({ books, categories, locale }: Props) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const t = labels[locale];
  const filtered = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase(locale);
    return books.filter((book) => {
      const matchesQuery = !needle || [book.title, book.author_name, book.description ?? "", book.category_name ?? ""]
        .some((value) => value.toLocaleLowerCase(locale).includes(needle));
      return matchesQuery && (category === "all" || book.category_name === categories.find((item) => item.id === category)?.name);
    });
  }, [books, categories, category, locale, query]);

  return <div className="catalogue-explorer">
    <div className="catalogue-filters">
      <label className="catalogue-search">
        <span className="sr-only">{t.search}</span>
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t.search} />
      </label>
      <label className="catalogue-category">
        <span className="sr-only">{t.category}</span>
        <select value={category} onChange={(event) => setCategory(event.target.value)}>
          <option value="all">{t.category}</option>
          {categories.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
        </select>
      </label>
    </div>
    {filtered.length === 0 ? <div className="catalogue-empty"><p>{t.empty}</p></div> :
      <div className="catalogue-grid">
        {filtered.map((book) => <article className="catalogue-book" key={book.id}>
          <div className="catalogue-cover" aria-hidden="true">
            {book.cover_url ? <Image src={book.cover_url} alt="" fill sizes="(max-width: 700px) 80vw, 280px" unoptimized /> : <><span>اقرأ</span><small>IQRAA</small></>}
          </div>
          <div className="catalogue-book-body">
            <h3><Link href={`/${locale}/books/${book.slug}`}>{book.title}</Link></h3>
            <p className="catalogue-author">{book.author_name}</p>
            {book.category_name && <span className="catalogue-category-tag">{book.category_name}</span>}
            <p className="catalogue-description">{book.description}</p>
            <div className="catalogue-book-bottom">
              <strong>{formatXof(Number(book.price_xof), locale)}</strong>
              <Link className="button button-small button-outline" href={`/${locale}/books/${book.slug}`}>{t.discover} →</Link>
            </div>
          </div>
        </article>)}
      </div>}
  </div>;
}
