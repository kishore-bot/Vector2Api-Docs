from vector2.db import Model, key


class Book(Model, tenant=True):
    id: int = key()
    tenant_id: str
    title: str
