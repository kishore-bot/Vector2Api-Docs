"""Writes `src/core/names.json`: what each module of `vector2` offers. Vecto checks its answers with it.
Only reads the files of the engine; runs none. Usage: python scripts/names.py ["../../Vector2Api 2.0"]"""

import ast
import json
import sys
from pathlib import Path

root = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).parents[3] / "Vector2Api 2.0")
tops = [root / "engine/python/python/vector2", *sorted((root / "modules").glob("**/python/vector2"))]


def offers(file: Path) -> set[str]:
    names, listed = set(), None
    for node in ast.parse(file.read_text(encoding="utf-8")).body:
        match node:
            case ast.Assign(targets=[ast.Name(id="__all__")], value=ast.List() | ast.Tuple()):
                listed = {one.value for one in node.value.elts if isinstance(one, ast.Constant)}
            case ast.Assign():
                names |= {one.id for one in node.targets if isinstance(one, ast.Name)}
            case ast.AnnAssign(target=ast.Name(id=name)) | ast.TypeAlias(name=ast.Name(id=name)):
                names.add(name)
            case ast.FunctionDef() | ast.AsyncFunctionDef() | ast.ClassDef():
                names.add(node.name)
            case ast.ImportFrom():
                names |= {one.asname or one.name for one in node.names}
    return {name for name in (listed if listed is not None else names) if not name.startswith("_")}


found: dict[str, set[str]] = {}
for top in tops:
    for file in top.rglob("*.py"):
        parts = file.relative_to(top.parent).with_suffix("").parts
        parts = parts[:-1] if parts[-1] == "__init__" else parts
        # Deeper files belong to the engine; apps import from the first two levels.
        if 0 < len(parts) <= 2 and not any(part.startswith("_") for part in parts):
            found.setdefault(".".join(parts), set()).update(offers(file))
if len(found) < 10:
    raise SystemExit(f"no engine in {root}")
out = Path(__file__).parents[1] / "src/core/names.json"
text = ",\n".join(f" {json.dumps(name)}: {json.dumps(sorted(found[name]))}" for name in sorted(found))
out.write_text("{\n" + text + "\n}\n", encoding="utf-8", newline="\n")
print(len(found), "modules,", sum(map(len, found.values())), "names")
