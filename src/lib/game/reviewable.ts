import { notInArray } from "drizzle-orm";
import { mistakes } from "@/db/schema";

/* Lessons whose questions are not "work out the number": a missed one cannot
   be asked again as a sum (5536 ÷ 7 checked as "790 R 6"), so old rows from
   them are left out of the list, the count and the crown. */
export const NOT_REVIEWED = ["verifyDS"];
export const reviewable = notInArray(mistakes.topicId, NOT_REVIEWED);
