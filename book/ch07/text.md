Most services keep their data in a database. The work around it is always the same: turn a request into a
statement, keep values out of the SQL text, read rows into objects, put several writes into one transaction,
cut a long list into pages, and change the tables when the classes change. This chapter shows how Vector2API
does each of them, with a recipe book.

You met `Model`, `@db` and `@repo` in chapter 2. Here they are in full, as far as a first book needs.

## The settings and the models

{{file app/vector.toml}}

{{file app/model.py}}

`Ref(Recipe, on_delete="cascade")` says that `recipe_id` holds the key of a recipe. A link to a recipe that
does not exist is refused, and when a recipe is removed its ingredients go with it. `Index()` makes the
look-up by recipe fast. `unique=[("recipe_id", "name")]` says that a recipe cannot have the same ingredient
twice.

## What goes in and out

{{file app/dto.py}}

`RecipeFull` is a row together with its children. `Children(Ingredient.recipe_id, only=Ingredient.name)`
brings the names of the ingredients that point at this recipe, `Count` brings their number. `RecipePage` is a
page of a list: the rows, and the text that asks for the next page.

## The database functions

{{file app/repo.py}}

Each one is a plan made at the start. The words that you use here are `add`, `load`, `page`, `get` and
`remove`; there are also `find`, `save`, `change`, `count`, `group` and `check`.

`optional(...)` leaves a condition out when its argument is `None`. So one function serves both "all recipes"
and "recipes with this word in the title", and you write no `if`.

## The routes

{{file app/app.py}}

{{seen "check"}}

## Writing: one request, one transaction

`add` calls the repo once for the recipe and once for each ingredient. Inside a `@command` all these calls use
one transaction. It is committed when the method ends, and undone when anything in it raises.

{{seen "add"}}

Now a recipe with the same ingredient twice:

{{seen "clash"}}

The second ingredient broke the unique rule. What about the recipe itself, which was already written?

{{seen "after-clash"}}

There is no Toast. The whole command was undone. You did not write a line for that, but you did have to put
the writes into the same `@command`. Two requests would be two transactions.

## Reading: one row with its children

{{seen "one"}}

A list of names and a count arrive with the row. `load` reads them in one go; on PostgreSQL it is a single
statement.

## Reading: pages

A list that can grow must be cut. Add two more recipes:

{{seen "add2"}}

{{seen "add3"}}

Ask for two at a time. `next` is a cursor:

{{seen "page1"}}

{{seen "page2"}}

`next` is `null` on the last page. The cursor is plain text in base64: it holds the values that the list is
sorted by, so a client can read them. If the sort key is a field that you do not show, the engine seals the
cursor, and needs a key in the settings for it.

Search:

{{seen "search"}}

On SQLite the search without case knows only the ASCII letters.

Deleting takes the ingredients along:

{{seen "delete"}}

{{seen "gone"}}

## Changing the tables

`vector2 dev` writes the changes that cannot lose data, and records each one in the folder `migrations`. For a
server you use `vector2 migrate`. Run it against an empty database:

{{seen "migrate"}}

Put one recipe in, without a server:

{{seen "first-row"}}

## A mistake: a new field that every row needs

You decide that a recipe has a number of servings, add `servings: int` to `Recipe`, and change `create` to
fill it for new rows:

{{file app_migrate/model.py lines=6-10}}

{{seen "migrate-new-field"}}

Nothing was changed. The old rows have no value for the new column, so the statement would fail, and the old
version of the app, which may still be running, does not know the column. The message names a safe way in two
releases, and an approval code for the person who has looked at the plan and wants it anyway.

The shorter repair is a default: `servings: int = 2`. Delete the migration that was not applied, and run
`migrate` again:

{{seen "migrate-default"}}

Now the step is marked `safe`, and the old rows got 2.

The habit to keep: a new field in a table that has data needs a default or must allow `None`.

## More than one database

`[db]` is the first one and `[db.NAME]` another. A `@db("NAME")` function uses it. A transaction never spans
two databases, so keep rows that must change together in one.

## When not to use these words

The words cover reading and writing rows, filters, pages, groups and relations. A query with window
functions, a recursive tree or a report over many tables is often clearer as SQL. Do not twist the words into
doing it; see what [database.md](database.md) offers for your database, or keep such a report in a tool that
is made for it. For lists, search and changes in one app, see [queries.md](queries.md).

## What it costs

You give up Python inside a query, as chapter 4 said, and you learn a small language. In return the tenant
rule of chapter 9 is added to every statement, values never become part of the SQL text, and the plan is made
once.

## Summary

- A model is a table; `Ref`, `Index` and `unique` describe relations and rules.
- The words of `@db` are plans, checked at the start.
- All writes of one `@command` are one transaction.
- `load` with `Children` and `Count` reads a row with its children; `page` cuts a list and gives a cursor.
- Migrations that can lose data are not applied by themselves. A new field needs a default.
