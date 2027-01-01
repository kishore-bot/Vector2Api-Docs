from vector2 import Conflict


class OutOfStock(Conflict):
    """There are not enough items."""

    code = "E_OUT_OF_STOCK"
