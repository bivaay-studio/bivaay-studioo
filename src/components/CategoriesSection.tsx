import { retryCatalog, useCatalog } from '../lib/live';
import { STUDIO_IMAGES } from '../data/studioData';
import { CategoryTile } from './CategoryTile';
import { StudioImage } from './StudioImage';
import { Loader, LoadError } from './ui';

interface CategoriesSectionProps {
  /** Opens the Shop page filtered to this category. */
  onSelectCategory: (name: string) => void;
}

const pill = 'shrink-0 inline-flex items-center gap-1 pl-1 pr-4 py-1 rounded-full border text-label-sm font-label whitespace-nowrap cursor-pointer';

/** Home page category row. Every category, name and photo comes from the admin. */
export function CategoriesSection({ onSelectCategory }: CategoriesSectionProps) {
  const { categories, loading, failed } = useCatalog();
  if (!loading && !failed && categories.length === 0) return <section id="categories" />;

  return (
    <section id="categories" className="pt-4 sm:py-18 bg-surface">
      <div className="max-w-[1280px] mx-auto sm:px-6 flex flex-col gap-2 sm:gap-8">
        <div className="sm:hidden px-4 flex items-baseline justify-between gap-2">
          <h2 className="font-headline text-title-lg text-primary">Aapka favourite kya hai?</h2>
          <span aria-hidden="true" className="font-accent text-body-sm text-secondary whitespace-nowrap">Swipe →</span>
        </div>
        <div className="max-sm:hidden flex flex-col items-center text-center gap-2">
          <h2 className="font-headline text-headline-lg text-primary text-balance">Aapka favourite kya hai?</h2>
          <p className="font-body text-body-lg text-on-surface-muted">Har mood ke liye kuch na kuch hai.</p>
        </div>

        {loading ? (
          <Loader label="Categories load ho rahi hain..." />
        ) : failed && categories.length === 0 ? (
          <LoadError onRetry={retryCatalog} />
        ) : (
          <>
          <div className="sm:hidden flex items-center gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <button type="button" onClick={() => onSelectCategory('')} className={`${pill} bg-primary text-on-primary border-primary`}>
              <img src={STUDIO_IMAGES.heroEditorialGifts} alt="" className="w-8 h-8 rounded-full object-cover border border-warm-beige" />
              Sab Dikhao
            </button>
            {categories.map((category) => (
              <button key={category.id} type="button" onClick={() => onSelectCategory(category.name)} className={`${pill} bg-surface text-on-surface border-outline`}>
                {category.image ? (
                  <StudioImage src={category.image} alt="" className="w-8 h-8 rounded-full object-cover" />
                ) : (
                  <span aria-hidden="true" className="w-8 h-8 rounded-full bg-warm-beige/60 text-primary flex items-center justify-center">{category.name.charAt(0).toUpperCase()}</span>
                )}
                {category.name}
              </button>
            ))}
          </div>
          <div className="max-sm:hidden flex flex-wrap justify-center gap-6">
            {categories.map((category) => (
              <CategoryTile key={category.id} name={category.name} image={category.image} onClick={() => onSelectCategory(category.name)} />
            ))}
          </div>
          </>
        )}
      </div>
    </section>
  );
}
