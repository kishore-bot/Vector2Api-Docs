from collections.abc import Iterator
from dataclasses import dataclass, field
from typing import Protocol

from vector2 import provider


class Mail(Protocol):
    def send(self, to: str, text: str) -> None: ...


@dataclass
class Outbox:
    sent: list[str] = field(default_factory=list)


@provider
def outbox() -> Iterator[Outbox]:
    box = Outbox()
    print("outbox open")
    yield box
    print(f"outbox closed with {len(box.sent)} mails")


@provider(gives=Mail, flavor=("dev", "uat"))
class PrintedMail:
    def __init__(self, box: Outbox) -> None:
        self.box = box

    def send(self, to: str, text: str) -> None:
        self.box.sent.append(f"{to}: {text}")
        print(f"mail to {to}: {text}")
