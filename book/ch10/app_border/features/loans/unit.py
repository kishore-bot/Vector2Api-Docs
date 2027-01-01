from vector2 import Caller, command, unit

from features.books.api import Catalog
from features.books.service import BookCatalog
from features.loans.dto import LoanOut
from features.loans.repo import LoanRepo


@unit
class Loans:
    catalog: Catalog
    repo: LoanRepo

    @command(path="/{book_id}", allow="loans:write")
    async def lend(self, book_id: int, caller: Caller) -> LoanOut:
        title = await self.catalog.title(book_id)
        loan = await self.repo.lend(book_id, caller.user_id)
        return LoanOut(title, loan.borrower)
