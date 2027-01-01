from vector2 import repo
from vector2.db import add, change, db, find, get, remove, save

from dto import LinkOut
from model import Link


@repo
class LinkRepo:
    @db
    def create(self, name: str, url: str) -> Link:
        return add(Link(name=name, url=url))

    @db
    def all(self) -> list[LinkOut]:
        return find(Link, into=LinkOut, order=Link.name, limit=100)

    @db
    def one(self, name: str) -> Link:
        change(Link, where=[Link.name == name], visits=Link.visits + 1)
        return get(Link, name)

    @db
    def point(self, name: str, url: str) -> Link:
        save(Link, name, url=url)
        return get(Link, name)

    @db
    def delete(self, name: str) -> None:
        get(Link, name)
        remove(Link, where=[Link.name == name])
