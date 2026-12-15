// Splits an element's text into one span per letter for the intro animation.
// Screen readers get the text once, from a visually hidden copy, and skip the
// letter spans, which some of them would otherwise spell out one by one.
export default function (element) {
  const text = element.textContent.replace(/\s+/g, " ").trim();

  element.style.overflow = "hidden";
  element.textContent = "";

  const label = document.createElement("span");
  label.className = "visually-hidden";
  label.textContent = text;

  const letters = document.createElement("span");
  letters.setAttribute("aria-hidden", "true");
  for (const char of text) {
    const span = document.createElement("span");
    if (char === " ") {
      span.textContent = " ";
    } else {
      span.className = "animatedis";
      span.textContent = char;
    }
    letters.appendChild(span);
  }

  element.append(label, letters);
  return element;
}
