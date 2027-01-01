"""Search in the guides, by words (BM25). It works without a key and without a network."""

import json
import math
import re
from collections import Counter
from pathlib import Path
from typing import TypedDict

FILE = Path(__file__).parent.parent.parent / "dist" / "search.js"
MOST, MOST_OF_ONE_PAGE, MOST_LETTERS = 6, 2, 3500
# Its example questions would win against the guides that answer them.
ABOUT_VECTO = "ask_ai.html"
STOP = set("a about am an and any anyone are as at be been being but by can could did do does for from has have how i if in into is it its me my of on or our should so somebody some than that the their them then there these they this those to us use was way we were what when where which while who why will with would you your".split())


class Guide(TypedDict):
    title: str
    section: str
    body: str
    url: str


def words(text: str) -> list[str]:
    """Whole words. A name such as `module_call` counts as itself and as its parts."""
    found = []
    for word in re.findall(r"[a-z0-9_.]*[a-z0-9]", text.lower()):
        parts = [part for part in re.split(r"[_.]", word) if part]
        found += [word, *parts] if len(parts) > 1 else parts
    return [_stem(word) for word in found if word not in STOP]


def _stem(word: str) -> str:
    if len(word) > 4 and word.endswith("ies"):
        return word[:-3] + "y"
    return word[:-1] if len(word) > 3 and word.endswith("s") and not word.endswith("ss") else word


class Guides:
    def __init__(self, sections: list[Guide]):
        self.sections = [one for one in sections if one["body"].strip() and not one["url"].startswith(ABOUT_VECTO)]
        self.text = "\n".join(one["body"] for one in self.sections)
        # A word of the title counts like several words of the text.
        self._counts = [
            Counter(words(one["body"]) + 4 * words(f"{one['title']} {one['section']}")) for one in self.sections
        ]
        self._sizes = [sum(count.values()) for count in self._counts]
        self._average = sum(self._sizes) / max(1, len(self._sizes))
        self._in = Counter(word for count in self._counts for word in count)

    @classmethod
    def load(cls, file: Path = FILE) -> "Guides":
        if not file.exists():
            raise FileNotFoundError(f"{file} is missing. Build the site first: bun run build")
        return cls(json.loads(file.read_text(encoding="utf-8").split("=", 1)[1]))

    def find(self, question: str) -> list[Guide]:
        asked = set(words(question))
        # The book explains what the guides say: to look something up, the guide comes first.
        scored = [(self._score(asked, i) * (0.8 if self.sections[i]["url"].startswith("book") else 1), i)
                  for i in range(len(self.sections))]
        chosen: list[Guide] = []
        pages: Counter[str] = Counter()
        for score, i in sorted(scored, key=lambda one: (-one[0], one[1])):
            page = self.sections[i]["url"].split("#")[0]
            if score <= 0 or len(chosen) == MOST:
                break
            if pages[page] < MOST_OF_ONE_PAGE:
                pages[page] += 1
                chosen.append(self.sections[i])
        return chosen

    def _score(self, asked: set[str], i: int) -> float:
        score = 0.0
        for word in asked:
            times = self._counts[i][word]
            if times:
                rare = math.log(1 + (len(self.sections) - self._in[word] + 0.5) / (self._in[word] + 0.5))
                score += rare * times * 2.2 / (times + 1.2 * (0.25 + 0.75 * self._sizes[i] / self._average))
        # A section with more of the asked words comes before one that only repeats one of them.
        return score * math.sqrt(sum(1 for word in asked if self._counts[i][word]) / len(asked)) if asked else 0.0
