# Design System

Initiate is a workspace. Pages read as one continuous canvas for scanning, comparing, and acting, structured by typography, spacing, and dividers instead of nested cards. Light and dark themes are equal.

## Framework

- [shadcn/ui](https://ui.shadcn.com) in the `new-york` style on [Radix UI](https://www.radix-ui.com), with primitives in [`src/components/ui/`](src/components/ui). Icons come from `lucide-react`, charts from ECharts, and toasts from Sonner.
- Tailwind CSS 4 reads its tokens from CSS variables in [`src/styles.css`](src/styles.css). There is no Tailwind config file.

## Colors

- Blue means action, focus, and selection, and nothing else. Do not add accent colors, gradients, or glass effects to management pages.
- The home page is on the page background too. Its color comes from the pictures of the services.
- Red marks deletion, irreversible actions, and errors. Green, amber, and red may show a state, but never fill large areas.
- Use `text-primary` and `text-destructive` for colored text, never the fill colors. They have their own tokens that meet WCAG AA in both themes.

## Typography

- Montserrat sets the interface. Lora is reserved for long-form editorial content. Fira Code is for IDs, references, and code, never decoration.
- Page titles in the app stay compact. Oversized headings belong to public landing pages only.
- Labels use sentence case unless the source data requires otherwise.

## Layout

- Start a page with `PageShell`, `PageHeader`, and `PageContent` or `PageSection`. They fill the available width, so never add a centered wrapper, an outer card, or another `main` landmark, which `AppShell` already renders.
- Separate sections and peer metrics with one-pixel dividers in one grid, square at the page edge. Cards are only for objects such as services, organizations, plans, and grants.
- Use the 4-pixel spacing scale: 8 to 16 pixels inside a group, 16 to 24 for gutters and padding, and 32 or more only on public pages and in empty states.
- Tables and lists stretch across the page. On phones, use the `stacked` table so each row becomes a labeled block, unless people compare across columns; then let it scroll sideways.
- Touch targets are 44 pixels on touch screens. The shared controls handle this with `pointer-coarse`, so do not set smaller heights on them.
- Every page ends with a slim notice that the app is a concept, not for use in real situations. [`src/components/concept-notice.tsx`](src/components/concept-notice.tsx) stays fixed at the bottom of the screen, so anything pinned there or sized to the screen subtracts `--concept-notice-height`.

## Depth and Shape

- Content in the page flow has no shadow. Shadows mark temporary layers, such as menus, dialogs, and toolbars, which also keep a border. The top navigation has a very small one.
- Controls use the medium radius, and cards and dialogs the large one. Only avatars and status dots are round.
- Hover changes a background or border. Never lift or scale a card, and never use `transition-all`; name the properties that change.
- Keep motion short, and respect reduced-motion preferences. Pages fade into each other with a view transition, set in [`src/styles.css`](src/styles.css).

## Components

- **Requests**: Load page data with [`useRequest`](src/hooks/use-request.ts), so every page can show a skeleton, a plain error, and a way to try again. Never hide a failed request behind zeros, blank content, or defaults that look saved.
- **Empty and Failed**: Use [`empty.tsx`](src/components/ui/empty.tsx) with one title, one sentence, and the next action. Inside a table, use `TableSkeleton` and `TableMessage`.
- **Router Fallbacks**: [`loading.tsx`](src/components/loading.tsx), [`error.tsx`](src/components/error.tsx), and [`not-found.tsx`](src/components/not-found.tsx) must work without the app's providers, since the root route can fail before those mount.
- **Confirmations**: Ask through `confirm` from [`usePrompt`](src/components/providers/prompt.tsx) before a destructive action, and name the action on its button. Never use `window.confirm`.
- **Amounts**: Format money with `formatAmount`, and totals with `sumByCurrency` and `formatSums`. Never add two currencies together.
- **Buttons**: One primary button per task area. Use outline for supporting actions and ghost for navigation and toolbars.
- **Forms**: Group long forms with `FormSection` and end them with `FormActions` from [`form-section.tsx`](src/components/ui/form-section.tsx). Pair an invalid field's color with a message. Take pictures with [`image-field.tsx`](src/components/ui/image-field.tsx), which checks type and size before an upload.
- **Metrics and Details**: [`metrics.tsx`](src/components/ui/metrics.tsx) shows peer numbers, only ones the data supports. [`details.tsx`](src/components/ui/details.tsx) lists facts about one record.
- **Status**: Use [`status-badge.tsx`](src/components/ui/status-badge.tsx) for orders, invoices, milestones, and proposals. It pairs a dot with the word, so color is never the only signal.
- **Next Step**: [`order-next-step.tsx`](<src/routes/(platform)/manage/-components/order-next-step.tsx>) opens an order with the one thing to do next, worded in [`order-steps.ts`](src/lib/order-steps.ts). Show nothing when nothing is left to do.
- **Tabs**: Use the `line` variant for the sections and filters of a page, and the default variant for a small switch inside one. Put what a tab changes inside `TabsContent`.
- **Mobile Navigation**: [`section-menu.tsx`](src/components/section-menu.tsx) names the current section and opens the sidebar as a sheet. Keep search and the profile visible.
- **Missing Pictures**: Show the initials of the name, not a broken or placeholder image.
- **Icon Buttons**: Give each an accessible name, and a tooltip when its meaning is not visible in text.
- **Outside the App Shell**: Sign-in and onboarding use [`standalone-frame.tsx`](src/components/standalone-frame.tsx).
