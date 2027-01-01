from typing import Annotated

from vector2.db import Index, Model, Ref, key


class Recipe(Model):
    id: int = key()
    title: str
    minutes: int
    servings: int


class Ingredient(Model, unique=[("recipe_id", "name")]):
    id: int = key()
    recipe_id: Annotated[int, Ref(Recipe, on_delete="cascade"), Index()]
    name: str
    grams: int
