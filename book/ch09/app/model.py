from vector2.db import Model, key


class Note(Model, tenant=True):
    id: int = key()
    tenant_id: str
    owner: str
    text: str
