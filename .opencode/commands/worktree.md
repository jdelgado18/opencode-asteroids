---
description: Crea un worktree local en .worktrees/<nombre>
agent: build
---

Crea un worktree Git en este proyecto usando el argumento "$ARGUMENTS".

Reglas:

1. Normaliza el argumento a un slug válido para Git: minúsculas; los espacios y cualquier carácter que no sea `a-z`, `0-9`, `.`, `_` o `-` se convierten en `-`; elimina guiones al inicio y al final. Si el resultado está vacío, avisa y no hagas nada.
2. Ejecuta, desde la raíz del repositorio, exactamente este comando usando la herramienta shell, con la ruta entre comillas: `git worktree add ".worktrees/<slug>"`.
3. Comprueba el resultado con `git worktree list` y responde indicando la carpeta y la rama creadas.
4. Si los argumentos son muy largos, simplifícalos a un nombre significativo.

No borres ni modifiques ningún worktree existente.
