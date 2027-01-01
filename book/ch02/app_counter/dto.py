from dataclasses import dataclass
from typing import Annotated

from vector2 import Pattern

Name = Annotated[str, Pattern(r"[a-z0-9-]{1,30}")]
Target = Annotated[str, Pattern(r"https://(docs\.python\.org|github\.com)(/\S*)?")]


@dataclass
class NewLink:
    name: Name
    url: Target


@dataclass
class NewTarget:
    url: Target


@dataclass
class LinkOut:
    name: str
    url: str
