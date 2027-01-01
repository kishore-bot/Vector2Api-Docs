from vector2.db import Model, key


class Line(Model):
    id: int = key()
    text: str
