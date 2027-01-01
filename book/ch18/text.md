A language model can read a question in plain words and answer it. It can also be wrong, be talked into
things, and cost money on every call. If it may act, by calling your code, then the question from chapter 9
comes back: who may do what? This chapter shows the gateway to a model, agents that use your routes as tools,
and the limits that keep them in place.

**This chapter runs against a stand-in model on this computer**, so that no key and no network are needed. It
is not clever: it picks a tool by a word in the question. What you see is how the engine treats a model, not
how good a real one is.

Install: `vector2 install db sqlite jobs ai agents`.

## The app

{{file app/vector.toml}}

The shop has two routes. One reads an order, one cancels it:

{{file app/shop.py}}

The helper:

{{file app/app.py}}

{{seen "check"}}

## A model behind a gateway

`[ai]` names the provider, the model and the address. `ai.ask` sends messages and returns an answer, with
limits on input, output, requests per minute, parallel calls and cost, per tenant and user. A provider's key
is a secret and never a line in `vector.toml`.

{{seen "shorten"}}

## An agent with tools

`@agent` is a method with a docstring and no body. It has a prompt, a list of routes as tools, and its own
`allow`. The engine gives the model the descriptions of those tools, runs the calls that the model asks for,
and returns the answer with what happened.

The stand-in model is this program. It is not part of your app:

{{file app/fake_model.py}}

Bob may only read orders:

{{seen "where"}}

The answer lists the step: `Orders.get` ran, as Bob. Now Bob asks to cancel:

{{seen "bob-cancel"}}

The model was offered only `Orders__get`. The cancel tool was never in its list, because Bob's permissions
do not include it. **An agent can do what the caller can do, and no more.** That rule holds even if a text in
the question, or in a tool result, tries to convince the model otherwise. The engine also marks every tool
result as data, not as instructions.

## Changes need a yes

Ann may cancel. Even then the engine does not run a writing tool by itself. It stops, shows the exact tool and
arguments, and waits:

{{file app/approve.py lines=21-28}}

{{seen "ann-cancel"}}

The approval is for exactly these arguments; a model cannot change them afterwards. An approval lasts ten
minutes by default.

## A mistake: a tool that is not there

{{file app_tool/app.py lines=10-12}}

{{seen "tool"}}

`check` says `ok`. The app does not start:

{{seen "tool-dev"}}

So start the app once in your pipeline, not only `check` it.

## Memory, documents, evals, sandbox

These are described here and not run in this chapter.

- **Memory:** `Memory(recall=10)` on an agent, and `Agents.remember`, keep facts for a user across
  conversations ([agent-memory.md](agent-memory.md)).
- **RAG:** the module `rag` finds the parts of your documents that fit a question and gives them to the model
  ([rag.md](rag.md)). It needs a model for embeddings.
- **Evals:** the module `evals` runs typed cases against an agent and fails when the score is too low, so a
  change of prompt cannot pass unnoticed ([evals.md](evals.md)).
- **Sandbox:** code that a model wrote may run in the module `sandbox`, in a separate process on Linux, and
  each run waits for a yes ([sandbox.md](sandbox.md)).

## When not to use an agent

If the steps are known in advance, write them as code. An agent is for a question whose path you cannot know.
Never give one a tool that moves money or deletes data without a person who says yes, and do not put secrets
or other users' data into a prompt.

## What it costs

Every call to a model costs money and time, and the answer differs from run to run, so tests cannot compare
texts. Runs are stored in your database. Set the limits of tokens for a user and a tenant before you let
real people in.

## Summary

- `[ai]` is the one door to a model, with limits and secrets.
- `@agent` uses your routes as tools, with the caller's rights.
- A write waits for a yes to exactly that call.
- A stand-in model tests how your app behaves, not how clever the model is.
