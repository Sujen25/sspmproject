---
applyTo: "{app,components}/**/*.{tsx,ts,css}"
---

# UI implementation

- Build application UI from shadcn/ui components. Before creating a custom UI component or primitive, check the installed components and shadcn registries; add and compose the closest suitable shadcn component instead. Create a custom component only when shadcn has no suitable option and composition cannot reasonably meet the requirement. Keep any necessary custom component small and explain why it is needed.
- Follow the current project configuration in `components.json` and the shadcn skill at `.agents/skills/shadcn/SKILL.md`. This app uses Next.js App Router, React Server Components, Tailwind CSS v4, the Base UI shadcn base, the `base-nova` style, `lucide-react`, and the `@/components/ui` and `@/lib/utils` aliases. Re-check the actual config rather than assuming these values if it changes.
- Before using or changing a shadcn component API, run `npx shadcn@latest docs <component>` and consult the linked current documentation and examples. Check installed components first; use `npx shadcn@latest info --json` when project configuration or installed components are unclear. Use the package manager configured by this project for CLI commands.
- Prefer composing existing components, their built-in variants, and semantic theme tokens over custom markup, styles, or new abstractions. Use `className` for layout, not to override component colors or typography. Put theme changes in `app/globals.css`.
- Follow the shadcn skill's critical rules for composition, forms, styling, and icons. In particular: use `FieldGroup`/`Field` for forms; use `gap-*` rather than `space-x-*`/`space-y-*`; use semantic colors rather than raw palette colors or manual `dark:` overrides; use `cn()` for conditional classes; and choose Base UI APIs (`render`, not Radix-only `asChild`) where custom triggers are needed.
- Preserve accessibility and required component structure: group menu/select items in their group, give Dialog/Sheet/Drawer a title, use the full Card composition, and keep `TabsTrigger` inside `TabsList`. Prefer shadcn `Alert`, `Empty`, `Separator`, `Skeleton`, and `Badge` over hand-built equivalents.
- In Server Component files, keep components server-rendered unless client state, effects, event handlers, or browser APIs require a client boundary; add `"use client"` only at the narrowest necessary boundary.
- After adding a component, read the added source and verify imports, composition, and adherence to the shadcn skill before using it.
