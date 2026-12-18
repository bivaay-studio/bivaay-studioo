import { StudioImage } from './StudioImage';
import { Icon } from './ui';

interface CategoryTileProps {
  name: string;
  /** Empty = no photo yet; a letter is shown instead. */
  image?: string;
  /** "all" shows a grid icon instead of a photo. */
  all?: boolean;
  selected?: boolean;
  size?: 'lg' | 'md';
  onClick: () => void;
}

export function CategoryTile({ name, image, all, selected, size = 'lg', onClick }: CategoryTileProps) {
  const dimension = size === 'lg' ? 'w-32 h-32' : 'w-20 h-20 sm:w-24 sm:h-24';
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className="group flex flex-col items-center gap-2 text-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-md p-1 shrink-0 max-w-[8.5rem]"
    >
      <div
        className={`${dimension} rounded-full overflow-hidden border bg-surface-container-low flex items-center justify-center transition-colors duration-state-change ${
          selected ? 'border-2 border-primary ring-2 ring-primary/20' : 'border-outline group-hover:border-primary'
        }`}
      >
        {all ? (
          <Icon name="grid_view" className="text-headline-md text-primary" />
        ) : image ? (
          <StudioImage src={image} alt={name} className="w-full h-full object-cover transition-transform duration-card-hover group-hover:scale-105" />
        ) : (
          <span aria-hidden="true" className="w-full h-full flex items-center justify-center bg-warm-beige/60 font-headline text-headline-md text-primary">
            {name.charAt(0).toUpperCase()}
          </span>
        )}
      </div>
      <span className={`font-label text-label-lg break-words transition-colors ${selected ? 'text-primary underline underline-offset-4' : 'text-on-surface group-hover:text-primary'}`}>
        {name}
      </span>
    </button>
  );
}
