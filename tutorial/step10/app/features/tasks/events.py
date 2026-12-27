from dataclasses import dataclass

from vector2 import event


@event
@dataclass
class TaskDone:
    id: int
    title: str
