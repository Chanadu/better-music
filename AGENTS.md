# Better Music

Use Tailwind CSS for UI styling throughout this project. Prefer Tailwind utilities and responsive variants in component markup. Define shared theme tokens and reusable Tailwind utilities in `frontend/src/app.css`.

Use a pointer cursor for enabled buttons throughout the app. Disabled buttons should show a non-interactive cursor.

Use the Slate Glacier palette for new UI components. Reference its shared color tokens from Tailwind classes.

Prefer Flowbite Svelte components where they fit the UI, including BottomNav for the mobile dock, Sidebar for desktop navigation, and Toast for brief success confirmations. Style them with Tailwind and the shared Slate Glacier tokens. Keep save errors and retry actions inline.

Use the redesign mockups as references for page structure, layout, and hierarchy. Adapt visual details to the available components, real content, and responsive behavior.

Give distinct UI elements their own component files when the separation makes a screen or layout easier to understand, even if a component is used only once. Keep the mobile dock and desktop sidebar in separate components and share their navigation data and route logic.

Look for reusable components on existing pages and in the component library. Reuse them when doing so simplifies implementation. Extend an existing component to support a related variant or interaction when it fits the component's purpose, and preserve the behavior its current callers rely on. Extract repeated UI patterns or interactions when shared code makes the screens easier to maintain.
