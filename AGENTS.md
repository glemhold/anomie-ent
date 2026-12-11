<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Store architecture
- Keep customer pages under the pathless `_store` layout and administrator pages under `_authenticated/admin`; layouts render Outlet so detail pages remain reachable.
- Use the existing database RPCs for transactional checkout, discount validation, and token-protected confirmations; they enforce prices, stock, and customer privacy server-side.
- Use authenticated database clients and admin-only RLS for management operations; the browser role check controls presentation, never authorization.
- Product and content images are selected from the centralized media library; uploaded design assets use hosted asset pointers rather than committed binaries.

- Assign the owner role only through the email-confirmation lifecycle trigger; verified identity is required so unrelated signups cannot gain store access.

- Render the customer homepage and unsaved store-editor preview through the shared Homepage presentation so design changes match the storefront.
- Store homepage design controls in site_settings; never persist unsaved editor drafts to browser storage.
- Administrator access requires the verified owner role and an OAuth-authenticated session; Lovable is the only enabled sign-in provider.

- Use container-width breakpoints for homepage grids so phone previews match the real phone storefront.
- Keep unsaved store-design changes through background refreshes and confirm navigation away before discarding.
