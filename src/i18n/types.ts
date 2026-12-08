/** Same shape as the English dictionary, every leaf a string. Enforces complete translations at compile time. */
export type DeepString<T> = T extends string
  ? string
  : T extends readonly (infer U)[]
    ? DeepString<U>[]
    : { [K in keyof T]: DeepString<T[K]> };
