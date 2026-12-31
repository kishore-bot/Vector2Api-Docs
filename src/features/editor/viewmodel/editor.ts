import { state } from "../../../core/state";
import { endings, known } from "../model/languages";

export class EditorViewModel {
  readonly language = state("python");
  readonly notice = state("Edit only. Code is never run.");
  readonly place = state("Ln 1, Col 1");

  /** Code comes in from a guide or from Vecto. */
  took(language: string) {
    this.language.value = known(language);
    this.notice.value = "Review before use. Undo restores your code.";
  }
  copied(done: boolean) {
    this.notice.value = done ? "Copied" : "Use Ctrl/Cmd+C";
  }
  moved(line: number, column: number) {
    this.place.value = "Ln " + line + ", Col " + column;
  }
  get fileName() {
    return "example." + endings[this.language.value];
  }
  /** Ask first when code of the user would be replaced. */
  mustAsk(now: string, next: string) {
    return now !== "" && now !== next;
  }
}
