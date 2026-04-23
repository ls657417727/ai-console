# Database resource module - development steps

## Scope summary
- Implement database list page under `resource/database/index.tsx` (cards + search + create dialog).
- Implement database detail/edit page under `resource/database/view-page.tsx`.
- Add database table create page under `/space/resource/database-add/` route.
- Wire to server endpoints under `/atai-agent-platform/api/v1/database` and `/database/table`.

## API references (from `servers`)
- `databaseListGet({ space_id, page, size, name? })` -> list databases.
- `databaseCreatePost({ database: { name, description? } })` -> create.
- `databaseUpdateByDbIdPost(dbId, { database: { name, description? } })` -> update basic info.
- `databaseDeletePost({ param: { pks: [dbId] } })` -> delete.
- `databaseTableListGet({ space_id, db_id, page, size })` -> list tables.
- `databaseTableCreatePost({ table: { dbId, name, description, head } })` -> create table.
- `databaseTableUpdateByTableIdPost(tableId, { table: { name, description, head } })` -> update table.
- `databaseTableDeletePost({ param: { pks: [tableId] } })` -> delete table.
- Field schema: `TableHeadSchema { name, type_, description, default, isNullable }`.

Note: API schema does not show `name` filter for database list nor a `database detail` endpoint. Confirm with backend or accept extra params if supported.

## Step 1: routing + entry points
- Add new route file for `/_authenticated/space/resource/database-add/`.
- Ensure `/space/resource` tabs render database list when `type=database`.
- Keep existing `/space/resource/database` route to load edit/detail view with `search.id`.

## Step 2: database list page (cards)
- Build list screen in `resource/database/index.tsx` similar to `plugin/index.tsx`.
- Use `useAuth` for `activeSpace`, show `SelectSpacePlaceholder` when missing.
- Search bar:
  - One input field: database name.
  - Hook to `useTable` (or manual fetch) and pass search params.
- Card layout:
  - Use `plugin/card.tsx` as layout reference.
  - Show name + description + metrics (`dataCount`, `dataSize`) as available.
  - Hover actions: `Edit` and `Delete` only.
- Create button:
  - Opens create dialog (see Step 3).

## Step 3: create database dialog
- Use `DialogComp` + `react-hook-form` + `zod` (see `dataset-create-dialog.tsx` for pattern).
- Fields:
  - name (required, pattern: `^[a-zA-Z_][a-zA-Z0-9_]*$`, max 64).
  - description (optional, max 255).
- On submit: call `databaseCreatePost`, close dialog, reload list.

## Step 4: edit database page layout
- File: `resource/database/view-page.tsx`.
- Query `id` from route search, fetch database detail by id (use list cache or backend detail endpoint).
- Layout reference: `features/space/evaluation/evaluation-dataset-page.tsx`.
  - Left panel: database table list with pagination + `Create table` button.
  - Right panel: tabs (Structure / Test data / Online data).

## Step 5: table list (left panel)
- Fetch using `databaseTableListGet` with `db_id` + `space_id`.
- Render list of tables with basic metadata (name + updated time if available).
- Select a table to edit; store `selectedTable` state for right panel.
- Add `Delete` action per table with confirmation.
- `Create table` button navigates to `/_authenticated/space/resource/database-add/` with `dbId` in search.

## Step 6: table structure tab (right panel)
- Reuse the same UI/layout as the create-table page.
- Fields:
  - Table name (Input).
  - Table description (Input or Textarea).
- Field list table:
  - Columns: Field name, Type (Select), Description, Default, Required (Switch), Actions (Delete).
  - `Import fields` and `Add field` buttons above the table.
  - `Add field` appends an editable row.
  - `Import fields` can be a stub or hook for future import workflow.

## Step 7: dirty detection + FixedActionBar
- Track `initialTableState` vs `currentTableState` (table name + description + head list).
- Use deep equality (`lodash-es/isEqual`) to decide if dirty.
- When dirty: show `FixedActionBar` with Save/Cancel.
- Cancel: restore from `initialTableState`.
- Save:
  - Validate each field and show inline errors.
  - If valid, call `databaseTableUpdateByTableIdPost`, then refresh table list and reset `initialTableState`.

## Step 8: create-table page
- New page at `/_authenticated/space/resource/database-add/`.
- Same form + field table as Step 6.
- Save action: call `databaseTableCreatePost`, then navigate back to edit page and trigger reload.
- Cancel action: navigate back to edit page without saving.

## Step 9: data refresh + navigation
- After create/update/delete, reload database list or table list.
- For add-table page return, pass `dbId` in search and trigger a refresh in edit page.

## Step 10: placeholders for tabs
- Tabs `Test data` and `Online data` can be placeholders (empty state / Coming soon) until implemented.

## Validation and UX notes
- Enforce name patterns for database and table fields.
- Show per-cell error messages or highlight invalid cells.
- Disable actions when API is loading.
- Handle missing `activeSpace` and missing `id` with toast + redirect.

## Quick verification checklist
- List shows cards, search works, create dialog submits.
- Edit page loads with left list + right tabs.
- Table structure edits show FixedActionBar only when dirty.
- Save validates and persists; Cancel resets.
- Add-table page returns and refreshes list.
