from dataclasses import dataclass
from typing import Annotated

from vector2.db import Children, Count

from features.tasks.model import Comment


@dataclass
class TaskFull:
    id: int
    title: str
    done: bool
    comments: Annotated[list[str], Children(Comment.task_id, only=Comment.text, limit=50)]
    comment_count: Annotated[int, Count(Comment.task_id)]
