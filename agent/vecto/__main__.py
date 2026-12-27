"""python -m vecto serve | chat"""

import os
import sys

# LangGraph can send every question to LangSmith. Never here.
os.environ["LANGSMITH_TRACING"] = os.environ["LANGCHAIN_TRACING_V2"] = "false"

from langgraph.checkpoint.memory import InMemorySaver  # noqa: E402

from .graph import build  # noqa: E402
from .guides import Guides  # noqa: E402
from .model import model  # noqa: E402
from .server import server  # noqa: E402
from .settings import SettingsError, read  # noqa: E402

GREY, PLAIN = "\033[90m", "\033[0m"


def chat(graph) -> None:
    """Shows the thinking in grey and the answer as it comes."""
    thread = {"configurable": {"thread_id": "terminal"}}
    print("Ask Vecto about Vector2API. An empty line ends.")
    while question := input("\n> ").strip():
        try:
            for kind, part in graph.stream({"question": question, "code": ""}, thread, stream_mode=["messages", "updates"]):
                if kind == "messages":
                    piece = part[0]
                    if thought := piece.additional_kwargs.get("reasoning_content"):
                        print(f"{GREY}{thought}{PLAIN}", end="", flush=True)
                    if part[1]["langgraph_node"] == "answer":
                        print(piece.text, end="", flush=True)
                elif made_up := part.get("check", {}).get("unknown"):
                    print(f"\n{GREY}Not in the guides: {', '.join(made_up)}{PLAIN}\n")
                elif "nothing" in part:
                    print(part["nothing"]["answer"])
        except Exception as wrong:  # noqa: BLE001 - keep the chat open
            print(f"\nThe model did not answer ({type(wrong).__name__}). Check the key, the model and your limit at build.nvidia.com.")
        guides = graph.get_state(thread).values.get("guides", [])
        print(f"\n{GREY}Guides: {', '.join(one['url'] for one in guides) or 'none'}{PLAIN}")


def main() -> int:
    word = sys.argv[1] if len(sys.argv) > 1 else "serve"
    if word not in ("serve", "chat"):
        print("use: serve or chat")
        return 2
    try:
        settings, guides = read(), Guides.load()
    except (SettingsError, FileNotFoundError) as wrong:
        print(wrong)
        return 1
    if word == "chat":
        chat(build(model(settings, thinking=settings.thinking), guides, InMemorySaver()))
        return 0
    with server(build(model(settings, thinking=settings.thinking_web), guides), settings.port, settings.model) as serving:
        print(f"Vecto answers at http://127.0.0.1:{settings.port}/v1/chat/completions with {settings.model}")
        serving.serve_forever()
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (KeyboardInterrupt, EOFError):
        print()
