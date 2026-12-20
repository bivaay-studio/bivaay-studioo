export function variantsOf(p: { price: number; options?: string }): Record<string, number>;
export function fetchProducts(env: Record<string, unknown>, fields?: string[]): Promise<any[] | null>;
export function productsBase(env: Record<string, unknown>): { url: string; key: string } | null;
