# HeyJordy CX Engine - Design Guidelines

## Design Approach

**System Selected:** Material Design with Linear-inspired refinements

**Rationale:** Enterprise B2B SaaS requiring clarity, efficiency, and professional polish. Material Design provides robust component patterns for data-heavy interfaces, while Linear's aesthetic brings modern refinement to the enterprise context.

**Key References:**
- Linear: Clean layouts, subtle interactions, professional typography
- Intercom: Messaging interface patterns, conversation flows
- Notion: Content organization, sidebar navigation
- Material Design: Form components, data tables, consistent patterns

## Core Design Principles

1. **Clarity Over Decoration** - Information hierarchy drives all decisions
2. **Efficient Workflows** - Minimal clicks to complete tasks
3. **Professional Polish** - Trustworthy, enterprise-grade aesthetics
4. **Scalable Architecture** - Consistent patterns across all features

---

## Typography

**Font Families:**
- Primary: Inter (via Google Fonts) - UI, body text, data
- Monospace: JetBrains Mono - workflow code, IDs, technical data

**Hierarchy:**
- Headings: `text-3xl` (32px), `text-2xl` (24px), `text-xl` (20px) - font-semibold
- Body: `text-base` (16px) - font-normal
- Small/Meta: `text-sm` (14px), `text-xs` (12px) - font-medium for labels
- Buttons/CTAs: `text-sm` font-semibold, uppercase tracking-wide for primary actions

---

## Layout System

**Spacing Primitives:** Use Tailwind units of **2, 4, 6, 8, 12, 16**
- Component padding: `p-4`, `p-6`, `p-8`
- Section spacing: `space-y-6`, `space-y-8`
- Grid gaps: `gap-4`, `gap-6`, `gap-8`
- Page margins: `px-6 py-8` (mobile), `px-8 py-12` (desktop)

**Grid Structure:**
- Dashboard cards: `grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6`
- Admin tables: Full-width with max-w-7xl container
- Workflow builder: Two-column split (sidebar + canvas)
- Messaging: Three-column (conversations list + chat + details)

**Container Constraints:**
- Marketing pages: `max-w-7xl`
- App dashboards: `max-w-screen-2xl`
- Forms: `max-w-2xl`
- Modals: `max-w-3xl`

---

## Component Library

### Navigation
- **App Sidebar:** Fixed left, 240px wide, dark background with subtle borders
  - Logo at top, navigation icons with labels
  - Tenant switcher dropdown at bottom
  - Active state: subtle left border accent
- **Top Bar:** Fixed, contains search, notifications, user menu
  - Height: 64px, subtle bottom border
  
### Dashboard Cards
- White background, subtle border, rounded corners (rounded-lg)
- Card header: Title (text-lg font-semibold) + action button
- Card body: `p-6` with organized content sections
- Metrics: Large numbers (text-3xl font-bold) with small labels below
- Hover: subtle shadow elevation

### Workflow Builder
- **Canvas Area:** Light neutral background, grid pattern overlay
- **Node Cards:** White, rounded-lg, shadow-sm
  - Icon + title header
  - Connection points (circles) on sides
  - Compact form fields in body
- **Sidebar:** Template library with search, categorized accordions
- **Toolbar:** Top-aligned, contains save/publish/test actions

### Messaging Interface
- **Conversation List:** Left panel (320px)
  - Search bar at top
  - List items: avatar + name + preview + timestamp
  - Unread indicator: bold text + count badge
- **Chat Window:** Center panel, full height
  - Message bubbles: rounded-2xl, max-w-lg
  - User messages: right-aligned
  - AI/Agent messages: left-aligned with avatar
  - Input: Fixed bottom, with attachment button + send
- **Details Panel:** Right (280px), collapsible
  - Contact info, tags, workflow status

### Forms & Inputs
- Labels: `text-sm font-medium mb-2`
- Text inputs: `h-10 px-4 rounded-lg border`
- Focus state: ring-2 with offset
- Textareas: `min-h-24`
- Select dropdowns: Custom styled with chevron icon
- Checkboxes/Radios: Material Design style with smooth transitions

### Buttons
- **Primary:** Solid background, `px-6 py-2.5 rounded-lg font-semibold`
- **Secondary:** Border with transparent background
- **Ghost:** No border, subtle hover background
- **Icon Buttons:** Square (h-10 w-10), centered icon
- States: Hover darkens/lightens 10%, active scales 98%

### Tables
- Striped rows for readability
- Header: `bg-neutral-50 font-semibold text-sm`
- Cells: `px-6 py-4`
- Actions column: Right-aligned icon buttons
- Pagination: Bottom-aligned, shows range + controls

### Modals & Overlays
- Backdrop: Semi-transparent dark overlay
- Modal: Centered, white, rounded-xl, shadow-2xl
- Header: `px-6 py-4 border-b`, title + close button
- Body: `px-6 py-6`
- Footer: `px-6 py-4 border-t`, actions right-aligned

### Status & Feedback
- **Badges:** Pill-shaped, `px-3 py-1 text-xs font-medium rounded-full`
- **Alerts:** Banner style with icon, message, dismiss
- **Toasts:** Bottom-right notifications, auto-dismiss
- **Loading States:** Skeleton screens for data-heavy components

---

## Page-Specific Layouts

### Marketing/Landing Page
- **Hero Section:** Full-width, centered content, max-h-screen
  - Large headline (text-5xl font-bold)
  - Subheading (text-xl) with max-w-2xl
  - Two CTAs: primary "Start Free Trial" + secondary "Watch Demo"
  - Hero image/illustration: Right side or full background with overlay
- **Features Grid:** 3-column cards with icons, titles, descriptions
- **Social Proof:** Customer logos in 4-5 column grid
- **Product Screenshots:** Large, centered images with captions
- **Pricing:** 3-tier comparison table
- **CTA Section:** Centered, dark background, contrasting content
- **Footer:** Multi-column (Company, Product, Resources, Legal) + newsletter

### Login/Auth
- Centered card (max-w-md), minimal header logo
- Form fields stacked with consistent spacing (space-y-4)
- Social login buttons above divider
- Remember me checkbox + forgot password link
- Full-width submit button
- Sign up link below

### Client Dashboard
- Grid of metric cards (4 across)
- Recent conversations table
- Active workflows widget
- Quick actions panel
- Activity timeline

### Admin Panel
- Tabs: Tenants, Workflows, Billing, System
- Filterable data tables with search
- Bulk action controls
- Export functionality
- Detailed modal views for drilling down

---

## Images

**Hero Image:** Yes - large, professional illustration or product screenshot
- Placement: Right 60% of hero section or full background with gradient overlay
- Style: Modern, clean, showing dashboard interface or team collaboration
- Dimensions: Minimum 1920x1080 for hero backgrounds

**Product Screenshots:**
- Dashboard overview in features section
- Workflow builder interface in automation section
- Messaging interface in communication section
- Style: Clean browser mockups with subtle shadows

**Icons:**
- Use Heroicons (via CDN) throughout
- Solid style for filled states, outline for default
- Sizes: w-5 h-5 (default), w-6 h-6 (larger contexts)

**Avatars:**
- Circular, w-8 h-8 (small), w-10 h-10 (default), w-16 h-16 (large)
- Placeholder: Initials with generated background

---

## Animations

**Minimal, purposeful only:**
- Page transitions: None (instant navigation preferred)
- Modal entry: Subtle fade + scale from 95% to 100%
- Dropdown menus: Slide down with 150ms duration
- Loading states: Subtle pulse on skeleton screens
- Button clicks: Scale to 98% on active
- Hover states: 150ms transition on background/border changes

No scroll-triggered animations, parallax, or decorative motion.

---

## Accessibility

- Maintain WCAG AA contrast ratios minimum
- Focus visible on all interactive elements (ring-2)
- Semantic HTML throughout
- ARIA labels for icon-only buttons
- Keyboard navigation support for all workflows
- Screen reader tested component patterns