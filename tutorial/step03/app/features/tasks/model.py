from vector2.db import Model, key


class Task(Model):
    id: int = key()
    title: str
    done: bool = False
