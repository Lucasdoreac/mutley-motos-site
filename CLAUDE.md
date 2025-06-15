# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview
Mutley Motos - A modern, responsive website for a motorcycle parts and accessories business in Brasília, DF. The site features a racing theme inspired by the Muttley character from Wacky Races, emphasizing speed, quality, and performance.

## Business Information
- **Company**: Mutley Motos
- **Location**: Brasília, DF
- **Contact**: (61) 99234-1533
- **Services**: Motorcycle parts, accessories, installation, delivery
- **Theme**: Racing/Speed inspired by Muttley character
- **Target**: Motorcycle enthusiasts and owners in Brasília region

## Project Structure
```
/site1/
├── index.html              # Main website page (single-page application)
├── css/
│   └── style.css          # Complete styling with racing theme
├── js/
│   └── script.js          # Interactive functionality and animations
├── images/
│   ├── mutley-logo.svg    # Main company logo with racing Mutley
│   ├── hero-motorcycle.svg # Hero section motorcycle illustration
│   ├── engine-parts.svg   # Engine parts category illustration
│   ├── brake-parts.svg    # Brake system category illustration
│   ├── suspension.svg     # Suspension category illustration
│   ├── tires.svg          # Tires category illustration
│   ├── exhaust.svg        # Exhaust category illustration
│   ├── accessories.svg    # Accessories category illustration
│   ├── about-mutley.svg   # About section racing scene
│   └── racing-pattern.svg # Background pattern element
└── CLAUDE.md              # This documentation file
```

## Development Commands

### Local Development Server
```bash
# Start simple HTTP server for local development
python3 -m http.server 8000
# OR
php -S localhost:8000
# OR
npx serve .

# Then open: http://localhost:8000
```

### File Operations
```bash
# Create backup of current state
cp -r . ../mutley-motos-backup-$(date +%Y%m%d)

# Optimize SVG files (if needed)
svgo images/*.svg

# Check for broken links
grep -r "src=" . --include="*.html"
grep -r "href=" . --include="*.html"
```

## Architecture

### Frontend Architecture
- **Single Page Application (SPA)**: All content on one page with smooth scrolling navigation
- **Responsive Design**: Mobile-first approach with CSS Grid and Flexbox
- **Progressive Enhancement**: Works without JavaScript, enhanced with JS
- **Component-based CSS**: BEM-like methodology with CSS custom properties

### Technology Stack
- **HTML5**: Semantic markup with proper SEO meta tags
- **CSS3**: Modern CSS with custom properties, Grid, Flexbox, animations
- **Vanilla JavaScript**: No frameworks, pure ES6+ for lightweight performance
- **SVG Graphics**: Scalable vector graphics for all illustrations and logos
- **Web Fonts**: Google Fonts (Racing Sans One, Open Sans)
- **Icons**: Font Awesome 6.0 for UI icons

### Color Scheme (Racing Theme)
```css
--primary-color: #ff4444    /* Racing red */
--secondary-color: #1a1a1a  /* Carbon black */
--accent-color: #ffd700     /* Gold/yellow */
--text-color: #333          /* Dark gray */
--text-light: #666          /* Medium gray */
```

### Typography
- **Headers**: Racing Sans One (racing-style font)
- **Body**: Open Sans (clean, readable)
- **Logo**: Racing Sans One with uppercase transformation

## Key Features

### Interactive Elements
1. **Search Functionality**: Real-time search through motorcycle parts
2. **Category Navigation**: Direct links to WhatsApp with category-specific messages
3. **Contact Form Integration**: Form validation with WhatsApp redirect
4. **Smooth Scrolling**: Animated navigation between sections
5. **Responsive Menu**: Mobile-optimized navigation
6. **Animation on Scroll**: Elements animate as they enter viewport

### WhatsApp Integration
All contact actions redirect to WhatsApp with pre-filled messages:
- Contact number: `5561992341533`
- Category inquiries include part lists
- Contact form creates formatted message

### SEO Optimization
- Semantic HTML structure
- Meta descriptions and keywords
- Open Graph tags (can be added)
- Local business schema markup (can be added)
- Fast loading with optimized SVGs

## Content Management

### Adding New Parts Categories
1. Create new SVG illustration in `/images/` folder
2. Add category card in HTML:
```html
<div class="category-card">
    <img src="images/new-category.svg" alt="Category Name">
    <h3>Category Name</h3>
    <p>Description of parts</p>
    <a href="#" class="btn btn-outline">Ver Peças</a>
</div>
```
3. Update search data in `script.js`:
```javascript
const partsData = {
    'new-category': ['part1', 'part2', 'part3']
};
```

### Updating Contact Information
- Phone number in header: Line 29 in `index.html`
- WhatsApp links in JavaScript: Line 380 in `script.js`
- Footer contact: Line 221 in `index.html`

### Modifying Brand Colors
Update CSS custom properties in `:root` selector (lines 15-25 in `style.css`)

## Performance Considerations

### Image Optimization
- All graphics are SVG for scalability and performance
- Use `loading="lazy"` for images below the fold
- Consider WebP format for photographic content

### CSS Optimization
- CSS custom properties for consistent theming
- Efficient selectors avoiding deep nesting
- Minimized use of heavy effects (shadows, gradients)

### JavaScript Optimization
- Vanilla JS for minimal overhead
- Event delegation for dynamic content
- Debounced search for performance
- Intersection Observer for scroll animations

## Browser Support
- **Modern Browsers**: Chrome 60+, Firefox 60+, Safari 12+, Edge 79+
- **Mobile**: iOS Safari 12+, Chrome Mobile 60+
- **Fallbacks**: Graceful degradation for older browsers

## SEO and Marketing

### Local SEO Focus
- Business location (Brasília, DF) prominent in content
- Phone number formatted for Brazilian standards
- Service area clearly defined

### Content Strategy
- Racing theme appeals to motorcycle enthusiasts
- Technical parts information for serious riders
- Local business trust indicators

### Social Media Integration
- WhatsApp primary contact method (common in Brazil)
- Instagram-ready visual content
- Shareable racing-themed graphics

## Deployment

### Static Hosting Options
- **GitHub Pages**: Free hosting for static sites
- **Netlify**: Free tier with forms and analytics
- **Vercel**: Fast deployment with edge network
- **Traditional Hosting**: Any PHP/Apache server

### Pre-deployment Checklist
1. Test all WhatsApp links with correct phone number
2. Verify all images load properly
3. Test responsive design on mobile devices
4. Check form validation and error messages
5. Validate HTML and CSS
6. Test search functionality
7. Verify contact information accuracy

## Maintenance Tasks

### Regular Updates
- Update parts inventory in search data
- Refresh promotional content
- Update contact hours and information
- Monitor site performance and loading speeds

### Content Updates
- Seasonal promotions and offers
- New product categories
- Customer testimonials
- Racing event tie-ins

### Technical Maintenance
- Update dependencies (Font Awesome, Google Fonts)
- Monitor and fix broken links
- Optimize images and assets
- Security headers for production deployment

## Brand Guidelines

### Visual Identity
- Muttley character always in racing context
- Red and gold color scheme consistent throughout
- Speed lines and racing elements for motion
- Professional yet playful tone

### Voice and Tone
- Enthusiastic about motorcycles and racing
- Professional and knowledgeable about parts
- Local and accessible (Brasília community focus)
- Speed and quality emphasis

### Logo Usage
- Primary logo: `mutley-logo.svg`
- Maintain aspect ratio
- Minimum size: 40px height
- Always on solid background for readability

This documentation ensures consistent development and maintenance of the Mutley Motos website while preserving the racing theme and local business focus.