import { Fragment, type ReactNode, createElement } from "react";
import type { MessageKey, Messages } from "./messages/en";

type Values<T> = Record<string, T>;

const PLACEHOLDER = /\{(\w+)\}/g;

export interface Translate {
  (key: MessageKey, values?: Values<string | number>): string;
  /** Like the plain call, but values can be elements, such as a marked amount. */
  rich: (key: MessageKey, values: Values<ReactNode>) => ReactNode;
}

export function createTranslate(messages: Messages): Translate {
  const translate = (key: MessageKey, values: Values<string | number> = {}) =>
    messages[key].replace(PLACEHOLDER, (whole, name: string) => String(values[name] ?? whole));

  const rich = (key: MessageKey, values: Values<ReactNode>) =>
    messages[key]
      .split(PLACEHOLDER)
      .map((part, index) =>
        createElement(Fragment, { key: index }, index % 2 === 1 ? values[part] : part),
      );

  return Object.assign(translate, { rich });
}
