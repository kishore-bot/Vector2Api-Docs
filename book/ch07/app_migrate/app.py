from typing import Annotated

from vector2 import App, Created, NoContent, Range, command, query, unit

from dto import NewRecipe, RecipeFull, RecipePage
from repo import RecipeRepo


@unit
class Recipes:
    repo: RecipeRepo

    @command(path="/", public=True, success=Created("/recipes/{id}"))
    async def add(self, new: NewRecipe) -> RecipeFull:
        recipe = await self.repo.create(new.title, new.minutes)
        for one in new.ingredients:
            await self.repo.ingredient(recipe.id, one.name, one.grams)
        return await self.repo.full(recipe.id)

    @query(path="/{id}", public=True)
    async def one(self, id: int) -> RecipeFull:
        return await self.repo.full(id)

    @query(path="/", public=True)
    async def listed(
        self, text: str | None = None, size: Annotated[int, Range(1, 50)] = 2, after: str | None = None
    ) -> RecipePage:
        return await self.repo.listed(text, size, after)

    @command(path="/{id}", method="DELETE", public=True, success=NoContent())
    async def delete(self, id: int) -> None:
        await self.repo.delete(id)


app = App(Recipes)
