from vector2.db import Model, key


class Note(Model, tenant=True):
    id: int = key()
    owner: str
    text: str
