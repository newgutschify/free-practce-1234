import { ArrowLeft, BookOpen, Calendar, ChevronRight } from 'lucide-react';
import { Product } from '../types/catalog';
import { ProductCard } from './ProductCard';
import { SafeRichText } from './SafeRichText';

export interface PublicCmsPage {
  id: string;
  title_nl: string;
  slug: string;
  content_mdx_or_html: string;
  meta_title: string;
  meta_description: string;
  canonical_url?: string;
  updated_at: string;
}

export interface PublicBlogPost {
  id: string;
  title_nl: string;
  slug: string;
  excerpt_nl: string;
  content_mdx_or_html: string;
  cover_image_url: string | null;
  category_label: string;
  category_slug: string | null;
  meta_title?: string;
  meta_description?: string;
  canonical_url?: string;
  published_at: string | null;
  products: Product[];
}

export function CmsPageView({
  page,
  onBack,
}: {
  page: PublicCmsPage;
  onBack: () => void;
}) {
  return (
    <article className="mx-auto max-w-[820px] px-4 sm:px-6 py-10">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#0A3761] hover:text-[#FF6600] mb-6"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Terug naar overzicht</span>
      </button>
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-7 sm:p-10 shadow-sm">
        <h1 className="text-[30px] font-extrabold text-[#0A3761] tracking-tight">
          {page.title_nl}
        </h1>
        <p className="mt-1 text-[12.5px] text-slate-400">
          Laatst bijgewerkt: {new Date(page.updated_at).toLocaleDateString('nl-NL')}
        </p>
        <div className="mt-6 border-t border-slate-100 pt-4">
          <SafeRichText content={page.content_mdx_or_html} />
        </div>
      </div>
    </article>
  );
}

export function BlogListView({
  posts,
  onOpenPost,
  onBack,
}: {
  posts: PublicBlogPost[];
  onOpenPost: (slug: string) => void;
  onBack: () => void;
}) {
  return (
    <section className="mx-auto max-w-[1360px] px-4 sm:px-6 py-10">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#0A3761] hover:text-[#FF6600] mb-5"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Terug naar homepage</span>
      </button>
      <h1 className="inline-flex items-center gap-2.5 text-[28px] font-extrabold text-[#0A3761] tracking-tight block">
        <BookOpen className="h-7 w-7 text-[#FF6600]" />
        <span>Koopgidsen &amp; Advies</span>
      </h1>
      <p className="mt-1.5 text-[15px] text-slate-600">
        Onafhankelijke Nederlandse gidsen met actuele prijsvergelijkingen per product.
      </p>

      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {posts.map((post) => (
          <article
            key={post.id}
            className="group flex flex-col overflow-hidden rounded-xl border border-[#E2E8F0] bg-white transition-all hover:-translate-y-0.5 hover:shadow-md"
          >
            {post.cover_image_url && (
              <button
                type="button"
                onClick={() => onOpenPost(post.slug)}
                className="aspect-[16/9] w-full overflow-hidden bg-slate-100"
              >
                <img
                  src={post.cover_image_url}
                  alt={post.title_nl}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </button>
            )}
            <div className="flex flex-1 flex-col p-5">
              <div className="text-[12px] font-semibold text-[#047857]">
                {post.category_label}
              </div>
              <h2 className="mt-1.5 text-[18px] font-bold text-[#0A3761] leading-snug">
                <button
                  type="button"
                  onClick={() => onOpenPost(post.slug)}
                  className="text-left hover:underline"
                >
                  {post.title_nl}
                </button>
              </h2>
              <p className="mt-2 text-[13.5px] text-slate-600 leading-relaxed line-clamp-3">
                {post.excerpt_nl}
              </p>
              <div className="mt-auto pt-4 flex items-center justify-between text-[12.5px]">
                <span className="text-slate-400 tabular-nums">
                  {post.products.length} vergeleken producten
                </span>
                <button
                  type="button"
                  onClick={() => onOpenPost(post.slug)}
                  className="inline-flex items-center gap-1 font-bold text-[#FF6600] hover:underline"
                >
                  <span>Lees gids</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function BlogDetailView({
  post,
  wishlist,
  onToggleSave,
  onCompare,
  onBack,
}: {
  post: PublicBlogPost;
  wishlist: string[];
  onToggleSave: (id: string) => void;
  onCompare: (product: Product) => void;
  onBack: () => void;
}) {
  return (
    <article className="mx-auto max-w-[1160px] px-4 sm:px-6 py-10">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#0A3761] hover:text-[#FF6600] mb-6"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Alle koopgidsen</span>
      </button>

      <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-sm">
        {post.cover_image_url && (
          <div className="aspect-[21/9] w-full overflow-hidden bg-slate-100">
            <img
              src={post.cover_image_url}
              alt={post.title_nl}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
        )}
        <div className="p-6 sm:p-10 max-w-[820px]">
          <div className="flex items-center gap-3 text-[12.5px] text-slate-500">
            <span className="font-bold text-[#047857]">{post.category_label}</span>
            {post.published_at && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  {new Date(post.published_at).toLocaleDateString('nl-NL')}
                </span>
              </>
            )}
          </div>
          <h1 className="mt-2 text-[28px] sm:text-[34px] font-extrabold text-[#0A3761] tracking-tight leading-tight">
            {post.title_nl}
          </h1>
          <p className="mt-3 text-[16px] text-slate-600 leading-relaxed">{post.excerpt_nl}</p>
          <div className="mt-6 border-t border-slate-100 pt-4">
            <SafeRichText content={post.content_mdx_or_html} />
          </div>
        </div>
      </div>

      {/* Linked Comparison Cards rendered automatically inside/below the article */}
      {post.products.length > 0 && (
        <section className="mt-10">
          <h2 className="text-[22px] font-extrabold text-[#0A3761] mb-4">
            Vergeleken producten uit deze gids
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {post.products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                isSaved={wishlist.includes(product.id)}
                onToggleSave={onToggleSave}
                onCompare={onCompare}
              />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
