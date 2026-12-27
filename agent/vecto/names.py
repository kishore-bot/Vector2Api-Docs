"""Finds names in the code of an answer that no guide knows: the model made them up."""

import re

_BLOCK = re.compile(r"```(\w*)[^\n]*\n(.*?)```", re.S)
_FROM = re.compile(r"^\s*from\s+(vector2(?:\.\w+)*)\s+import\s+(\([^)]*\)|[^\n]+)", re.M)
_IMPORT = re.compile(r"^\s*import\s+(vector2(?:\.\w+)+)", re.M)


def block(answer: str) -> tuple[str, str, str]:
    """The text without its first code block, the language and the code."""
    found = _BLOCK.search(answer)
    if not found:
        return answer.strip(), "text", ""
    text = (answer[: found.start()] + answer[found.end() :]).strip()
    return text or "Review this example.", found[1] or "text", found[2].rstrip()


def unknown(answer: str, guides: str) -> list[str]:
    code = "\n".join(found[2] for found in _BLOCK.finditer(answer))
    names = set(_IMPORT.findall(code))
    for module, listed in _FROM.findall(code):
        names.add(module)
        for one in re.sub(r"#[^\n]*", "", listed).strip("()").split(","):
            if one.split():
                names.add(one.split()[0])
    return sorted(name for name in names if not re.search(rf"(?<![\w.]){re.escape(name)}(?!\w)", guides))
