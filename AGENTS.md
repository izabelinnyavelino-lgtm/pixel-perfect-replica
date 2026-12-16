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
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project architecture
- TanStack Start routes under `_authenticated` use a client-only Cloud Auth gate; private operations use RLS or authenticated server functions so the UI gate is never the security boundary.
- `src/lib/hc.ts` contains pure headcount and scenario calculations with rule tests in `src/test/hc.test.ts`; no store or role may net another unit's deficit against its excess.
- Domain views live in `src/components/app` and each module has its own file route; shared filters and shell cover all modules.
- Budget rows are individual positions linked to a version; only RPC approval changes version status to protect approved budgets.
- The Sólides token stays in server secrets; unverified payloads are never written to the employee base, avoiding fabricated field mappings.
- Demo records are explicitly marked and removable, never treated as imported real employees.
- Shared filters are URL search state on the authenticated layout so filtered views remain reproducible and shareable.
- New accounts get no app role; an explicitly designated administrator must be provisioned before any private data is accessible.
