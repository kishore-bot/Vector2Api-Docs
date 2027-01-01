from vector2 import App, Caller

from features.books import books
from features.loans import loans

app = App(books, loans, tokens={"ann-token": Caller("town", "ann", ("books:write", "loans:write"))})
