from vector2 import repo
from vector2.db import add, db

from features.loans.model import Loan


@repo
class LoanRepo:
    @db
    def lend(self, book_id: int, borrower: str) -> Loan:
        return add(Loan(book_id=book_id, borrower=borrower))
