from vector2 import Feature

from features.loans.unit import Loans

loans = Feature(Loans, needs=("books",))
