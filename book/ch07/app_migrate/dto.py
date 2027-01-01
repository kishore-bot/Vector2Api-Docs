from dataclasses import dataclass, field
from typing import Annotated

from vector2 import MaxLen, MinLen, Range
from vector2.db import Children, Count

from model import Ingredient


@dataclass
class NewIngredient:
    name: Annotated[str, MinLen(1), MaxLen(60)]
    grams: Annotated[int, Range(min=1)]


@dataclass
class NewRecipe:
    title: Annotated[str, MinLen(1), MaxLen(100)]
    minutes: Annotated[int, Range(1, 1000)]
    ingredients: Annotated[list[NewIngredient], MaxLen(30)] = field(default_factory=list)


@dataclass
class RecipeOut:
    id: int
    title: str
    minutes: int


@dataclass
class RecipeFull:
    id: int
    title: str
    minutes: int
    ingredients: Annotated[list[str], Children(Ingredient.recipe_id, only=Ingredient.name, limit=30)]
    count: Annotated[int, Count(Ingredient.recipe_id)]


@dataclass
class RecipePage:
    recipes: list[RecipeOut]
    next: str | None
