from vector2 import repo
from vector2.db import add, db, load, optional, page, remove, get

from dto import RecipeFull, RecipePage
from model import Ingredient, Recipe


@repo
class RecipeRepo:
    @db
    def create(self, title: str, minutes: int) -> Recipe:
        return add(Recipe(title=title, minutes=minutes, servings=4))

    @db
    def ingredient(self, recipe_id: int, name: str, grams: int) -> Ingredient:
        return add(Ingredient(recipe_id=recipe_id, name=name, grams=grams))

    @db
    def full(self, id: int) -> RecipeFull:
        return load(RecipeFull, id)

    @db
    def listed(self, text: str | None, size: int, after: str | None) -> RecipePage:
        return page(
            Recipe,
            into=RecipePage,
            where=[optional(Recipe.title.contains(text, case=False))],
            order=Recipe.id,
            size=size,
            cursor=after,
        )

    @db
    def delete(self, id: int) -> None:
        get(Recipe, id)
        remove(Recipe, where=[Recipe.id == id])
