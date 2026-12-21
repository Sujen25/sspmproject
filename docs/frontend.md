# Frontend Instructions

## Technology

- Use Next.js for all frontend implementation.
- Use shadcn/ui as the only component library and source of UI components.
- Follow the existing Next.js App Router, React, and TypeScript conventions in this repository.
- Use components from `components/ui` for buttons, inputs, dialogs, cards, menus, tables, forms, alerts, and other interface elements.

## Component Rules

- Do not install or use other UI component libraries or component kits.
- Do not recreate shadcn/ui components with custom HTML/CSS component implementations.
- Do not add raw styled replacements for components that shadcn/ui provides.
- Prefer shadcn/ui components already present in the project. When a required component is missing, add it through the shadcn/ui CLI or registry workflow.
- Compose complete screens from shadcn/ui primitives and repository application components.
- Keep application-specific layout and styling in the project; do not replace shadcn/ui primitives with third-party components.

## Styling

- Use Tailwind CSS for layout and styling.
- Preserve accessible structure and keyboard behavior provided by shadcn/ui.
- Use the existing design tokens, theme variables, and Tailwind conventions.
- Use responsive, mobile-friendly layouts while keeping the desktop school-computer workflow as the primary target.

## Implementation Requirements

- Build accessible labels, focus states, validation feedback, loading states, and error states.
- Use Next.js Server Components by default and Client Components only when browser state or interaction requires them.
- Use existing Next.js routing, layouts, loading states, and error handling patterns.
- Keep frontend behavior consistent with server-side authorization and validation.
- Do not bypass shadcn/ui to introduce a parallel component system.
