import { type ClassValue, cn as mergeClassNames } from "cn";

/** Merge class names, resolving Tailwind conflicts (later classes win). */
export function cn(...inputs: ClassValue[]) {
	return mergeClassNames(...inputs);
}
