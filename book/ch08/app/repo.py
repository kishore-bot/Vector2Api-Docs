from vector2 import repo
from vector2.db import Model, add, change, check, db, get, key

from errors import OutOfStock


class Item(Model, unique=[("name",)]):
    id: int = key()
    name: str
    left: int


@repo
class ItemRepo:
    @db
    def create(self, name: str, left: int) -> Item:
        return add(Item(name=name, left=left))

    @db
    def one(self, id: int) -> Item:
        return get(Item, id)

    @db
    def take(self, id: int, count: int) -> Item:
        item = get(Item, id, lock=True)
        check(item.left >= count, OutOfStock("not enough left"))
        change(Item, where=[Item.id == id], left=Item.left - count)
        return get(Item, id)
