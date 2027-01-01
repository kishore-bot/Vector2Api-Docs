from vector2.db import Model, key


class Link(Model):
    name: str = key()
    url: str
    visits: int = 0
