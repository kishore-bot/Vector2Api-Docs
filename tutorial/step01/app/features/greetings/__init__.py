"""The feature greetings. Others may import only `features.greetings.api`."""

from vector2 import Feature

from features.greetings.unit import Greetings

greetings = Feature(Greetings)
