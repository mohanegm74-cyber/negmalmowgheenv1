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

- Data lives in Lovable Cloud; keep all reads/writes through `useDB`/`setDB` in `src/lib/store.ts` so components stay backend-independent. localStorage is only a legacy-import source and a secondary local backup, never the authority.
- Distribution rules are a pure function in src/lib/distribute.ts with tests beside it.
- School normalization and supervisor selection validation share browser-safe helpers in `src/lib/schools.ts`, so imports, cloud reads, restores, and distribution use identical department-scoped links while preserving legacy fields for compatibility.
- Explicit redistribution refreshes cloud data through `refreshDB` in the store after pending writes; UI snapshots must not drive a new run because departments can send changes from other devices.
- Shared supervisor parsing and scoped school archival live in `src/lib/management.ts`, and plan selection/search lives in `src/lib/reports.ts`, with pure-rule tests so admin and department workflows stay consistent.
- Every cloud write first checks that the browser's signed-in account is still the one the tab loaded with (`assertSameAccount` in the store), because tabs share one sign-in and a switched account fails row-level security.
- Saving a plan replaces only the same department and month; older months stay so `previousMonthGrid` can put last month's unvisited schools first.
