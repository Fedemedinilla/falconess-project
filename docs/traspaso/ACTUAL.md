# Traspaso: el vigente está en `playtest-ui`

`main` no lleva el trabajo en curso. El traspaso vigente se lee desde `playtest-ui`:

```bash
git fetch origin playtest-ui
git show origin/playtest-ui:docs/traspaso/ACTUAL.md
```

Si hay un PR de traspaso abierto contra `playtest-ui` (ramas `claude/traspaso-*`), ese es más
nuevo: leer su `docs/traspaso/ACTUAL.md` desde la rama del PR.

Una rama de trabajo sale de `origin/playtest-ui` recién traído, no de `main`, y su PR apunta a
`playtest-ui`.

Este archivo solo existe en `main`. Cuando `playtest-ui` se mergee a `main`, el conflicto de este
archivo se resuelve quedándose con la versión de `playtest-ui`.
