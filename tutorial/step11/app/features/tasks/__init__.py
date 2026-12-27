"""The feature tasks. Others may import only `features.tasks.api`."""

from vector2 import Feature

from features.tasks.unit import Tasks
from features.tasks.helper import Helper

tasks = Feature(Tasks, Helper)
