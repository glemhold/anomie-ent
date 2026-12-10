import { describe, expect, it } from 'vitest';
import { storeDesign } from '@/lib/store-design';
describe('Store design controls', () => {
  it('keeps the supplied banner and product section visible by default', () => { expect(storeDesign().showBanner).toBe(true); expect(storeDesign().showProducts).toBe(true); });
  it('allows the owner to hide the banner', () => expect(storeDesign({ show_banner: 'false' }).showBanner).toBe(false));
  it('allows the owner to hide the product section', () => expect(storeDesign({ show_products: 'false' }).showProducts).toBe(false));
  it('supports a four-column catalog', () => expect(storeDesign({ product_columns: '4' }).columns).toBe(4));
  it('shows the whole supplied image unless crop is selected', () => { expect(storeDesign().bannerFit).toBe('contain'); expect(storeDesign({ banner_fit: 'cover' }).bannerFit).toBe('cover'); });
  it('keeps the banner height within the editor limits', () => { expect(storeDesign({ banner_height: '1000' }).bannerHeight).toBe(900); expect(storeDesign({ banner_height: '100' }).bannerHeight).toBe(300); });
});
