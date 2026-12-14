---
"@fransek/start": minor
---

The response helpers in `@fransek/start/api/response` are one `response` object: `response.json(c, result)`, `response.text(...)` and `response.empty(...)` replace `jsonResponse`, `textResponse` and `emptyResponse`, which are no longer exported. The templates, docs and skills use the new form.
