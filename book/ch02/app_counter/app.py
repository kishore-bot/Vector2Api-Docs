from vector2 import App, Caller, Created, NoContent, Redirect, command, query, unit

from dto import LinkOut, NewLink, NewTarget
from repo import LinkRepo


@unit
class Links:
    repo: LinkRepo

    @command(path="/", allow="links:write", success=Created("/go/{name}"))
    async def add(self, new: NewLink) -> LinkOut:
        return await self.repo.create(new.name, new.url)

    @query(path="/", public=True)
    async def all(self) -> list[LinkOut]:
        return await self.repo.all()

    @command(path="/{name}", method="PUT", allow="links:write")
    async def change(self, name: str, new: NewTarget) -> LinkOut:
        return await self.repo.point(name, new.url)

    @command(path="/{name}", method="DELETE", allow="links:write", success=NoContent())
    async def delete(self, name: str) -> None:
        await self.repo.delete(name)


@unit
class Go:
    repo: LinkRepo

    @query(path="/{name}", public=True)
    async def open(self, name: str) -> Redirect:
        link = await self.repo.one(name)
        return Redirect(link.url)


app = App(Links, Go, tokens={"dev-token": Caller("team", "ann", ("links:write",))})
