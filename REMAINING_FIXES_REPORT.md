# Remaining Fixes Report - PokéStop MTL

**Date:** February 20, 2026  
**Current Grade:** A-  
**Target Grade:** A (with Priority 1 & 2 fixes)

---

## Executive Summary

This report outlines the remaining issues and enhancements needed to bring PokéStop MTL from its current **A-** grade to a solid **A** rating. The major structural and accessibility issues have been resolved; remaining work focuses on polish, verification, and optional enhancements.

**Key Areas:**
- **Priority 1:** Critical accessibility and UX polish (hero image, contrast audit, form validation)
- **Priority 2:** Responsive design refinements (ultra-small mobile, ultra-wide desktop)
- **Priority 3:** Strategic feature enhancements (breadcrumbs, dark mode, image zoom)

---

## Priority 1 – Critical UX & Accessibility Polish

### 1. Replace Hero Placeholder Image

**Current State:**
- Hero section uses a gradient placeholder `<div>` with `aria-hidden="true"`
- No real image asset is implemented

**Required Actions:**
- [ ] Replace placeholder with a real hero image asset
- [ ] Implement proper `<img>` element with:
  - Performance-optimized formats (WebP/AVIF with fallbacks)
  - Appropriate `sizes` and `srcset` attributes for responsive loading
  - `loading="eager"` for above-the-fold hero (or `loading="lazy"` if below fold)
- [ ] Determine alt text strategy:
  - If decorative: use `alt=""` and `aria-hidden="true"`
  - If meaningful: provide descriptive alt text
- [ ] Test image performance and Core Web Vitals impact

**Files to Modify:**
- `index.html` (hero section)
- Potentially add new image assets to project

**Impact:** Improves visual quality, performance, and accessibility compliance.

---

### 2. Run Formal Color Contrast Audit

**Current State:**
- Visual inspection suggests contrast is acceptable
- No formal WCAG AA verification has been performed
- Secondary/muted text colors may be borderline

**Required Actions:**
- [ ] Run automated contrast audit using:
  - Browser DevTools (Accessibility panel)
  - Lighthouse accessibility audit
  - Online tools (WebAIM Contrast Checker, etc.)
- [ ] Test all text color combinations:
  - `--text-dark` on `--vault` backgrounds
  - `--text-soft` on `--vault` backgrounds
  - `--text-muted` on `--vault` backgrounds
  - White/near-white text on dark header/footer backgrounds
  - Muted white text on dark footer backgrounds
- [ ] Verify WCAG AA compliance (4.5:1 for normal text, 3:1 for large text)
- [ ] Adjust CSS custom properties if any combinations fail:
  - Modify OKLCH lightness values in `style.css`
  - Update `--text-soft` and `--text-muted` tokens if needed
- [ ] Document contrast ratios for future reference

**Files to Modify:**
- `style.css` (CSS custom properties for text colors)

**Impact:** Ensures WCAG AA compliance and legal accessibility requirements.

---

### 3. Formalize Form Error Handling

**Current State:**
- Contact form has basic success alerts
- No comprehensive validation error handling
- Missing ARIA error patterns

**Required Actions:**
- [ ] Implement client-side form validation (if not already present)
- [ ] Add ARIA error attributes:
  - `aria-invalid="true"` on invalid input fields
  - `aria-describedby` linking inputs to error messages
  - Error messages with `role="alert"` or `aria-live="polite"`
- [ ] Ensure error messages are:
  - Visually distinct (color, icon, styling)
  - Accessible to screen readers
  - Clear and actionable
- [ ] Test with keyboard navigation and screen readers
- [ ] Apply pattern to all forms:
  - Contact form
  - Newsletter signup
  - Any future checkout/login forms

**Files to Modify:**
- `app.js` (form validation logic)
- `style.css` (error message styling)
- `index.html` (form markup with ARIA attributes)

**Impact:** Improves accessibility and user experience for form interactions.

---

## Priority 2 – Responsive Design Refinements

### 4. Ultra-Small Mobile Optimizations (< 375px)

**Current State:**
- Product grids use 2 columns on mobile
- May feel dense on very small screens (< 375px)

**Required Actions:**
- [ ] Review analytics to determine if ultra-small device traffic is significant
- [ ] If needed, implement single-column product grid variant:
  - Add media query for `max-width: 374px` or `max-width: 360px`
  - Override `.product-grid` to `grid-template-columns: 1fr`
- [ ] Test spacing and padding on small devices:
  - Reduce excessive padding if needed
  - Ensure touch targets remain ≥ 44×44px
- [ ] Verify readability of text at small sizes
- [ ] Test on actual small devices (iPhone SE, older Android phones)

**Files to Modify:**
- `style.css` (responsive breakpoints and grid layouts)

**Impact:** Improves usability on very small mobile devices.

---

### 5. Ultra-Wide Desktop Optimizations (1920px+)

**Current State:**
- Container max-width is fixed at 1400px
- May not utilize ultra-wide screens effectively

**Required Actions:**
- [ ] Review analytics for ultra-wide desktop usage
- [ ] Consider implementing fluid max-width:
  - Use `max-width: clamp(1400px, 90vw, 1600px)` or similar
  - Prevents excessive stretching while utilizing space
- [ ] Test readability and line length on wide screens
- [ ] Ensure product grids don't become too sparse
- [ ] Consider optional breakpoint (~896–960px) for tablet-landscape optimization

**Files to Modify:**
- `style.css` (container max-width and breakpoints)

**Impact:** Better utilization of large desktop screens without breaking readability.

---

## Priority 3 – Strategic Feature Enhancements

### 6. Breadcrumb Navigation

**Current State:**
- No breadcrumb navigation implemented
- Users may lose context in category/product flows

**Required Actions:**
- [ ] Design breadcrumb component matching site aesthetic
- [ ] Implement breadcrumb trail for:
  - Shop/category pages
  - Product detail pages
  - Policy/legal pages
- [ ] Use semantic HTML (`<nav aria-label="Breadcrumb">` with `<ol>`)
- [ ] Ensure keyboard navigation and screen reader support
- [ ] Add to relevant page templates

**Files to Create/Modify:**
- New component in `app.js` or separate file
- `index.html` (breadcrumb markup)
- `style.css` (breadcrumb styling)

**Impact:** Improves navigation and user orientation within the site.

---

### 7. Dark Mode Support

**Current State:**
- No dark mode implementation
- Site uses light theme exclusively

**Required Actions:**
- [ ] Design dark mode color scheme:
  - Map existing CSS custom properties to dark variants
  - Ensure contrast ratios maintained
- [ ] Implement theme toggle:
  - Add toggle button to header/navigation
  - Store preference in localStorage
  - Respect `prefers-color-scheme` media query
- [ ] Update all color tokens:
  - Background colors
  - Text colors
  - Border colors
  - Accent colors
- [ ] Test all components in dark mode
- [ ] Ensure images/logos work in both themes

**Files to Modify:**
- `style.css` (dark mode color variables and media queries)
- `app.js` (theme toggle functionality)
- `index.html` (theme toggle button)

**Impact:** Modern UX feature that many users expect.

---

### 8. Image Zoom/Lightbox & Wishlist

**Current State:**
- Product images open in popup but no zoom functionality
- No wishlist feature

**Required Actions:**
- [ ] Implement image zoom/lightbox:
  - Click/tap to zoom product images
  - Keyboard navigation (arrow keys, Escape)
  - Touch gestures for mobile (pinch to zoom)
  - ARIA attributes for accessibility
- [ ] Add wishlist functionality:
  - Heart icon on product cards
  - Wishlist page/view
  - localStorage persistence
  - Integration with cart flow
- [ ] Ensure both features work with keyboard and screen readers

**Files to Modify:**
- `app.js` (zoom/lightbox and wishlist logic)
- `style.css` (zoom/lightbox styling)
- `index.html` (wishlist UI elements)

**Impact:** Enhances product browsing experience and aligns with ecommerce best practices.

---

## Additional Minor Improvements

### 9. Centralize Line-Height Values

**Current State:**
- Line heights are consistent but not codified in CSS variables

**Optional Action:**
- [ ] Create CSS custom properties for line heights:
  - `--line-height-tight`, `--line-height-normal`, `--line-height-relaxed`
- [ ] Replace hard-coded line-height values with variables
- [ ] Improves maintainability and consistency

**Files to Modify:**
- `style.css` (add line-height variables)

---

### 10. Enhanced Modal Focus Management

**Current State:**
- Product popup has basic focus handling
- Could be improved for WCAG AAA compliance

**Optional Action:**
- [ ] Set explicit initial focus target inside product modal (heading or primary action)
- [ ] Add programmatic announcements on modal open/close using `aria-live` regions
- [ ] Enhance keyboard navigation within modals

**Files to Modify:**
- `app.js` (modal focus and announcement logic)

---

## Testing Checklist

Before considering fixes complete, verify:

- [ ] All Priority 1 items tested with:
  - Keyboard navigation
  - Screen reader (NVDA/JAWS/VoiceOver)
  - Browser DevTools accessibility audit
  - Lighthouse accessibility score ≥ 95
- [ ] All Priority 2 items tested on:
  - Actual small devices (< 375px width)
  - Ultra-wide monitors (1920px+)
  - Various browser zoom levels (up to 200%)
- [ ] Color contrast verified with automated tools
- [ ] Forms tested with error states and validation
- [ ] Cross-browser testing (Chrome, Firefox, Safari, Edge)
- [ ] Performance impact assessed (Core Web Vitals)

---

## Implementation Timeline Estimate

- **Priority 1:** 4-6 hours
  - Hero image: 1-2 hours
  - Contrast audit: 1 hour
  - Form validation: 2-3 hours

- **Priority 2:** 2-3 hours
  - Ultra-small mobile: 1 hour
  - Ultra-wide desktop: 1-2 hours

- **Priority 3:** 8-12 hours (optional)
  - Breadcrumbs: 2-3 hours
  - Dark mode: 4-6 hours
  - Image zoom/wishlist: 2-3 hours

---

## Conclusion

The PokéStop MTL site has achieved an **A-** grade with major structural and accessibility improvements completed. The remaining work is primarily focused on polish, verification, and optional enhancements. Completing Priority 1 and Priority 2 items should bring the site to a solid **A** grade, while Priority 3 items represent strategic enhancements for competitive parity with leading ecommerce sites.

**Recommended Next Steps:**
1. Complete Priority 1 items (critical for accessibility compliance)
2. Complete Priority 2 items (improves edge-case device support)
3. Evaluate Priority 3 items based on business priorities and user feedback
