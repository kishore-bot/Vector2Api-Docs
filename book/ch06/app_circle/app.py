from dataclasses import dataclass
from typing import Annotated

from vector2 import App, Inject, Range, command, provider, query, service, settings, unit

from mail import Mail, Outbox


@settings("reminders")
class Config:
    sender: str
    per_message: Annotated[int, Range(1, 10)] = 3


@provider(scope="request")
class Visit:
    def __init__(self) -> None:
        self.steps: list[str] = []


@service
class Reminders:
    config: Config
    mail: Mail
    history: "History"

    def remind(self, to: str, tasks: list[str], visit: Visit) -> None:
        for task in tasks[: self.config.per_message]:
            self.mail.send(to, f"{task} (from {self.config.sender})")
            visit.steps.append(task)


@service
class History:
    reminders: Reminders


@dataclass
class NewReminder:
    to: str
    tasks: list[str]


@unit
class Outgoing:
    reminders: Reminders
    box: Outbox

    @command(path="/", public=True)
    async def send(self, new: NewReminder, visit: Inject[Visit]) -> list[str]:
        self.reminders.remind(new.to, new.tasks, visit)
        return visit.steps

    @query(public=True)
    def sent(self) -> list[str]:
        return self.box.sent


app = App(Outgoing)
