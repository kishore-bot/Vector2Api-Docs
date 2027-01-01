Files come into a service as uploads and leave it as downloads. Both are dangerous. A name can walk out of
its folder, a file can be too large for the memory, and one company can read what another stored. This
chapter shows the parts that Vector2API gives you, and which rules are yours.

Install: `vector2 install local`.

## The app

{{file app/vector.toml}}

The folder `manuals` holds a file that anybody may read:

{{file app/manuals/start.txt}}

{{file app/app.py}}

{{seen "check"}}

## Uploads

A form with `Upload` (chapter 5) brings a file. `MaxSize` limits it, and `save` stores it. `Storage` keeps the
files of each company in a folder of its own, and your code never names that folder. Make two small files,
`list.txt` with a line of text and `big.txt` with 200,000 zero bytes, and send them:

{{seen "add"}}

{{seen "big"}}

The name of a stored file comes from the client, so it has a pattern that allows only simple names:

{{seen "bad-name"}}

## Downloads

`-> Download` sends a file of the storage. The engine checks the route's `allow=`, then asks the storage with
the caller of the request, and only then sends the first byte. The type comes from the end of the name, and a
file is offered for saving:

{{seen "read"}}

Eve belongs to another company:

{{seen "eve-read"}}

{{seen "eve-list"}}

Which of the files of one company a single user may read is your rule: check it in the method, and do not
take a path from the request without looking at it.

## Files that are not in storage

`-> File` sends bytes that you made, or a file below a folder that `vector.toml` declares:

{{seen "export"}}

{{seen "manual"}}

`File.at` cannot leave its folder. Somebody tries to read your code:

{{seen "escape"}}

## Two mistakes

**An `Upload` without `Form()`.** A file travels in a form, not in JSON:

{{file app_noform/app.py lines=8-21}}

{{seen "noform"}}

The message says that `Upload` is not supported here; the repair is `Annotated[NewNote, Form()]`.

**A folder that is not declared.** The method names `guides`, but only `manuals` is in `[answers]`:

{{file app_folder/app.py lines=38-40}}

{{seen "folder-check"}}

`check` does not see it. The request:

{{seen "folder"}}

The client gets a 500 and the reason is in the log.

## Large uploads

A form holds the whole file for one request; if the connection breaks, the client starts again. For large
files, the module `uploads` takes them in parts, with the protocol tus: after a lost connection the client
asks how far it got and sends the rest. The finished file lands in storage, and a command takes it over.

Two requests for the same upload can arrive at the same moment, for example after a lost connection. The newer
one goes on; the older one stores nothing more and gets 409. This counts within one worker. A client of tus
asks with `HEAD` how far the upload got and goes on by itself. See [uploads.md](uploads.md).

## Keeping files elsewhere

`local` keeps files on this computer. With `s3`, `gcs` or `azure` the same code keeps them with a provider.
Links for a single file and WebDAV are in the module `files`, see [files.md](files.md). CSV in and out is
[csv.md](csv.md).

## When not to use these

A small value that you search by belongs into a table, not into a file. Do not serve your web page's own
files through a method: `[static]` does that. And do not keep secrets in a folder that a route reads.

## What it costs

A `Download` takes a place of `max_live` while it is sent, at most a quarter of them for one client. Local
storage is one computer: with more than one server, use a provider.

## Summary

- `Upload` with `MaxSize` and `Form()`; store it with `save`.
- Each company has its own folder in storage.
- `Download` and `File` send files; `File.at` cannot leave its folder.
- Check names that come from outside.
