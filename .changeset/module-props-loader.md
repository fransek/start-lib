---
"@fransek/start": minor
---

`ModuleProps` takes the module's loader as an optional second type argument and adds the `data` prop from it: `ModuleProps<"div", typeof client.getTodos>` in place of `ModuleProps<"div">` plus `data: LoaderData<typeof client.getTodos>`. Without it, `ModuleProps` is unchanged. The templates and the `start-module` skill use the new form.
