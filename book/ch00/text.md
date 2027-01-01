This book is about Vector2API, a framework for web services. You write typed Python classes. A program
written in Rust, called the engine, serves them over HTTP: it reads the request, finds the method, checks
the input and writes the answer. Your Python code runs only for the part that is yours.

## Who it is for

You know Python, and you have written a small web application, with Flask, FastAPI, Django or something
else. You do not need to know Rust, and you will not write any. You also do not need to know anything about
this project.

Words that a web developer knows are used without an explanation: request, status code, header, JSON.
Words that belong to Vector2API are explained when they first appear.

## How to read it

Read from the front. A chapter uses what the chapters before it have explained. Some chapters explain one
subject. Others build a project from start to end and use what you have read by then.

Each new thing starts with the problem that it solves. Then comes the smallest code that does it, and then
what happens when it runs, and why. Where it helps, you also see code that is wrong on purpose, the message
that you get for it, and the repair.

The files and the answers in this book are not typed by hand. Each chapter has a folder with real files.
A script starts them, sends the requests and stores what came back. The page shows those files and those
answers. Small things, such as the time a start took or the date in a header, will differ on your computer.

## What you need

- Linux on an x86-64 computer, or Windows with WSL. The listings of this book were run on Linux inside WSL.
- [uv](https://docs.astral.sh/uv/), which fetches Python and installs packages.
- A terminal, `curl`, and an editor.

Vector2API itself runs on Python 3.13, 3.14 and 3.15, on Linux with glibc 2.28 or newer and on Windows 10
or 11. This book uses Python 3.15.

## What is trial

The version that this book was run with is `2.0.0b2`. The letter b means beta: a test version. Names and
behaviour may still change before 2.0.0. Keep the exact number in your install command and in your project,
so that an update never happens without your knowledge.

The Windows packages are not signed yet, so the Windows feature Smart App Control may block them.

Do not put a beta into a system where a fault costs you money or other people their data, unless you have
tested the parts that you use yourself. That is a good rule for any framework, and more so for a young one.

## When something does not match

If your computer answers differently from this book, first check the version with `vector2 --version`.
The [guides](index.md) describe each subject in detail and may describe a newer state of the engine than the
published beta. How to tell the maintainers about a fault stands in [report.md](report.md).
