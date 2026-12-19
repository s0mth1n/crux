---
name: crux-tickets
description: "Break a plan or spec into small tickets with blocking order. Use only when asked to split work into tickets or issues."
disable-model-invocation: true
---

# crux-tickets

1. Read the plan and the code it touches before cutting anything.
2. Cut vertical slices: each ticket delivers one narrow behavior all the way through (data, logic, interface, tests) and can be shown or checked on its own. Avoid tickets that are one layer of a larger feature.
3. Make each slice small enough for one working session. If preparation would make the real change easy, put that first as its own ticket.
4. For a change that touches many call sites at once, do not force a slice. Sequence it as: add the new form beside the old; migrate callers in batches; remove the old form last, blocked by every batch.
5. For each ticket write: title, what it delivers, acceptance checks, and what blocks it ("none" if it can start now).
6. Show the list and ask whether the size and order are right. Only then create them in the tracker the project uses, blockers first, and report the identifiers.
