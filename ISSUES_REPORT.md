# Code Analysis Report - PokéStop MTL

## Critical Issues

### 1. **Language Detection Bug (app.js:14)**
**Location:** `app.js` line 14
**Issue:** `navigator.language` may be undefined in some environments (e.g., server-side rendering, certain browsers)
**Code:**
```javascript
let lang = (localStorage.getItem(LANG_KEY) || (navigator.language.startsWith('fr') ? 'fr' : 'en'));
```
**Fix:** Add null check:
```javascript
let lang = (localStorage.getItem(LANG_KEY) || (navigator.language && navigator.language.startsWith('fr') ? 'fr' : 'en'));
```

### 2. **Missing Search Input Placeholder (index.html:34)**
**Location:** `index.html` line 34
**Issue:** Search input has empty placeholder attribute, which is set via JavaScript but may cause accessibility issues
**Code:**
```html
<input type="text" id="search-input" placeholder="" aria-label="Search products" />
```
**Fix:** Add default placeholder or ensure it's set before render

### 3. **External Image URLs May Expire (index.html:171, 180)**
**Location:** `index.html` lines 171, 180
**Issue:** Using external Unsplash URLs that may expire or become unavailable
**Code:**
```html
<img src="https://images.unsplash.com/photo-1633356122544-f134220a6fb9?w=1920&q=80" alt="" />
```
**Fix:** Host images locally or use a CDN with permanent URLs

### 4. **Currency Mismatch (data.js:88)**
**Location:** `data.js` line 88
**Issue:** Currency is hardcoded as "USD" but prices appear to be in CAD (based on Canadian tax rate and Montreal location)
**Code:**
```javascript
currency: "USD",
```
**Fix:** Change to "CAD" or make it configurable

### 5. **Missing Alt Text on Images (index.html:171, 180)**
**Location:** `index.html` lines 171, 180
**Issue:** Images have empty alt attributes, which is bad for accessibility
**Fix:** Add descriptive alt text

## High Priority Issues

### 6. **Featured/New Arrivals Lists Computed at Module Level (app.js:423-428)**
**Location:** `app.js` lines 423-428
**Issue:** Lists are computed once when module loads, won't update if products array changes
**Code:**
```javascript
const featuredList = products.filter((p) => p.badge).length
  ? products.filter((p) => p.badge).slice(0, 8)
  : products.slice(0, 8);
```
**Fix:** Move computation into `renderHome()` function

### 7. **Grade Extraction Regex May Miss Cases (app.js:278)**
**Location:** `app.js` line 278
**Issue:** Regex pattern may not catch all grading formats (e.g., "BGS 9.5", "CGC 10")
**Code:**
```javascript
const rawGrade = product.grade || (name.match(/(?:PSA|Psa|BGS|CGC)\s*\d+/i) && name.match(/(?:PSA|Psa|BGS|CGC)\s*\d+/i)[0]) || '';
```
**Fix:** Improve regex to handle more grading formats and decimal grades

### 8. **Empty Mystery Packs Array (data.js:149)**
**Location:** `data.js` line 149
**Issue:** `mysteryPacks` is empty, but the UI expects mystery packs to be available
**Impact:** Mystery packs section will always show "No mystery packs at the moment"
**Fix:** Add mystery pack data or handle empty state better

### 9. **Price Formatting Doesn't Handle Zero Consistently (app.js:42)**
**Location:** `app.js` line 42
**Issue:** Returns "Contact" for zero price in both languages, but should use translation
**Code:**
```javascript
if (price === 0) return lang === 'fr' ? 'Contact' : 'Contact';
```
**Fix:** Use translation key: `t('price.contact')`

### 10. **Missing Error Handling for Image Loading**
**Location:** Multiple locations in `app.js`
**Issue:** While there are `onerror` handlers, they use inline SVG data URLs which may not render properly in all browsers
**Fix:** Consider using a proper placeholder image or better error handling

## Medium Priority Issues

### 11. **Duplicate Filter Logic (app.js:423-428)**
**Location:** `app.js` lines 423-428
**Issue:** `products.filter((p) => p.badge)` is called twice
**Fix:** Store result in variable

### 12. **Hardcoded Tax Rate (app.js:10)**
**Location:** `app.js` line 10
**Issue:** Tax rate is hardcoded (0.14975 = 14.975%), should be configurable or calculated based on location
**Fix:** Make configurable or calculate dynamically

### 13. **Missing Translation Keys**
**Location:** Various places
**Issue:** Some hardcoded strings that should use translation system:
- Password label (app.js:87)
- Contact form "Email" label (index.html:228)
- Various status messages

### 14. **Accessibility: Missing ARIA Labels**
**Location:** Various buttons and interactive elements
**Issue:** Some buttons lack proper ARIA labels or have generic ones
**Examples:**
- Cart remove button uses emoji (🗑) without proper label
- Some filter buttons may need better labels

### 15. **Performance: No Debouncing on Filter Changes**
**Location:** `app.js` filter rendering
**Issue:** Filter changes trigger immediate re-renders, could benefit from debouncing for better performance
**Note:** Search has debouncing, but filters don't

### 16. **Data Consistency: Stock Always 1 or 0 (data.js:119)**
**Location:** `data.js` line 119
**Issue:** Stock is always set to 1 or 0, doesn't reflect actual inventory quantities
**Code:**
```javascript
const stock = raw.status === 'available' ? 1 : 0;
```
**Fix:** Use actual stock values if available

### 17. **CSS: Potential Color Contrast Issues**
**Location:** `style.css`
**Issue:** Some color combinations may not meet WCAG AA standards:
- `.text-soft` color may have low contrast on light backgrounds
- Footer text colors on dark background

### 18. **Missing Input Validation**
**Location:** Contact form (index.html:225-232)
**Issue:** Form has `required` attributes but no client-side validation feedback beyond browser defaults
**Fix:** Add custom validation messages

### 19. **Cart Badge Display Logic (app.js:203)**
**Location:** `app.js` line 203
**Issue:** Uses `display: flex` and `display: none`, but badge element has `display: none` in HTML initially
**Code:**
```javascript
badge.style.display = n > 0 ? 'flex' : 'none';
```
**Note:** This is actually correct, but could use CSS classes instead

### 20. **SVG Accessibility (pokeball.svg)**
**Location:** `pokeball.svg`
**Issue:** SVG lacks title or description for screen readers
**Fix:** Add `<title>` and `<desc>` elements

## Low Priority / Code Quality Issues

### 21. **Console Statements in Production Code**
**Location:** Multiple locations in `app.js`
**Issue:** Console.error and console.warn statements should be removed or wrapped in development check
**Fix:** Use environment check or remove for production

### 22. **Magic Numbers**
**Location:** Various locations
**Issue:** Hardcoded values that should be constants:
- Price thresholds for rarity (data.js:126-129)
- Grid column counts
- Font sizes

### 23. **Inconsistent Naming**
**Location:** `data.js`
**Issue:** Mix of camelCase and snake_case:
- `imageUrl` vs `image`
- `nameFr` vs other properties

### 24. **Missing JSDoc Comments**
**Location:** All JavaScript files
**Issue:** Functions lack documentation comments
**Fix:** Add JSDoc comments for better maintainability

### 25. **Unused Helper Function**
**Location:** `data.js` line 11
**Issue:** `inferCategory` function is defined but `inferCategoryFromTitle` is used instead
**Fix:** Remove unused function or consolidate

### 26. **CSS: Redundant Styles**
**Location:** `style.css`
**Issue:** Some styles may be redundant or could be consolidated
**Example:** Multiple similar button styles

### 27. **Missing Meta Tags**
**Location:** `index.html`
**Issue:** Missing important meta tags:
- Open Graph tags for social sharing
- Twitter Card tags
- Theme color
- Description meta tag

### 28. **No Loading States**
**Location:** Various places
**Issue:** No loading indicators for:
- Image loading
- Form submissions
- Page transitions

### 29. **Missing Favicon**
**Location:** `index.html`
**Issue:** No favicon link in HTML head
**Fix:** Add favicon link

### 30. **No Error Boundaries**
**Location:** JavaScript code
**Issue:** No global error handling for uncaught exceptions
**Fix:** Add window.onerror handler

## Recommendations

1. **Add Unit Tests:** Critical functions like `parsePrice`, `formatPrice`, `validateEmail` should have tests
2. **Add E2E Tests:** Test critical user flows (add to cart, checkout, search)
3. **Implement Error Tracking:** Use a service like Sentry for production error tracking
4. **Add Analytics:** Track user interactions and conversions
5. **Performance Optimization:**
   - Lazy load images below the fold
   - Implement virtual scrolling for large product lists
   - Minify and bundle JavaScript/CSS
6. **Security:**
   - Sanitize all user inputs (already done for some)
   - Implement CSRF protection for forms
   - Add rate limiting for API calls (if backend exists)
7. **SEO:**
   - Add structured data (JSON-LD) for products
   - Implement proper URL structure
   - Add sitemap.xml and robots.txt

## Summary

**Total Issues Found:** 30
- **Critical:** 5
- **High Priority:** 5
- **Medium Priority:** 10
- **Low Priority:** 10

**Most Critical Issues to Fix First:**
1. Language detection bug (app.js:14)
2. Currency mismatch (data.js:88)
3. Featured/New Arrivals computation (app.js:423-428)
4. Missing alt text on images
5. Empty mystery packs array
