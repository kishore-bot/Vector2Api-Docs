from dataclasses import dataclass


@dataclass
class NewBook:
    title: str
    author: str


@dataclass
class BookOut:
    id: int
    title: str
    author: str
