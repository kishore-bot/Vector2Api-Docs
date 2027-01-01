from typing import Annotated

from vector2.db import Model, Unique, key


class Loan(Model, tenant=True):
    id: int = key()
    tenant_id: str
    book_id: Annotated[int, Unique()]
    borrower: str
