"""Takes the files out of the answer of the model."""

import re

FORM = """Give each file whole, in this form and with nothing else around it:
=== FILE path/of/the/file
the whole content
=== END"""
_FILE = re.compile(r"^=== FILE (\S+)[ \t]*\n(.*?)\n=== END[ \t]*$", re.S | re.M)
_FENCE = re.compile(r"\A```\w*\n(.*?)\n?```\s*\Z", re.S)


def files(answer: str) -> dict[str, str]:
    found = {}
    for path, text in _FILE.findall(answer.replace("\r\n", "\n")):
        fenced = _FENCE.match(text)
        found[path] = (fenced[1] if fenced else text).rstrip() + "\n"
    return found
