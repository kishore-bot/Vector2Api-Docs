from dataclasses import dataclass
from typing import Annotated

from vector2 import MaxLen, MinLen


@dataclass
class NewBook:
    title: Annotated[str, MinLen(1), MaxLen(100)]


@dataclass
class BookOut:
    id: int
    title: str
