export function storeDesign(settings: Record<string, string> = {}) {
  const height = Number(settings['banner_height'] || 680);
  const columns = Number(settings['product_columns'] || 3);
  return {
    bannerHeight: Math.min(900, Math.max(300, Number.isFinite(height) ? height : 680)),
    columns: columns === 4 ? 4 : columns === 2 ? 2 : 3,
    bannerFit: settings['banner_fit'] === 'cover' ? 'cover' as const : 'contain' as const,
    showBanner: settings['show_banner'] !== 'false',
    showProducts: settings['show_products'] !== 'false',
  };
}
