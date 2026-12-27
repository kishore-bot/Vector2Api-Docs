from dataclasses import dataclass

from vector2 import event


@event
@dataclass
class TaskFinished:
    id: int
    title: str
