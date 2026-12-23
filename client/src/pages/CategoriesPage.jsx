import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen } from 'lucide-react';
import { api } from '../lib/api';
import { PageLoader } from '../components/LoadingSkeleton';

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .categories()
      .then((d) => setCategories(d.categories || []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader />;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="max-w-2xl mb-10">
        <span className="text-xs font-semibold uppercase tracking-wider text-accent">
          Genres & Shelves
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink mt-1">
          Browse by category
        </h1>
        <p className="mt-2 text-sm sm:text-base text-muted">
          From midnight horror to quiet verse and honest life stories—step into the shelf that
          matches your mood tonight.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((cat) => (
          <Link
            key={cat.slug}
            to={`/explore?category=${cat.slug}`}
            className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-line bg-surface p-6 shadow-card transition-all hover:-translate-y-1 hover:shadow-lift"
          >
            <div
              className="absolute top-0 left-0 right-0 h-1.5 opacity-90"
              style={{ backgroundColor: cat.color || '#C25E3A' }}
            />
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="font-display text-2xl font-semibold text-ink group-hover:text-accent transition-colors">
                  {cat.name}
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-elevated px-2.5 py-1 text-xs font-medium text-muted">
                  <BookOpen className="h-3 w-3" />
                  {cat.storiesCount}
                </span>
              </div>
              <p className="text-sm text-muted leading-relaxed">{cat.description}</p>
            </div>
            <div className="mt-6 flex items-center gap-1.5 text-xs font-semibold text-accent">
              <span>Read {cat.name}</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
